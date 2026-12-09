import type { LoginInput, RegisterInput, UserProfile } from "@repo/contracts";
import { conflictError, unauthorizedError } from "../../infrastructure/http/errors.js";
import { appLogger } from "../../infrastructure/logger.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../../infrastructure/security/jwt.js";
import { hashPassword, verifyPassword } from "../../infrastructure/security/password.js";
import {
  createUser,
  findUserAuthById,
  findUserByEmailOrUsername,
  findUserByIdentifier,
  findUserProfileById,
  incrementUserTokenVersion,
  type UserProfileRecord,
} from "./repository.js";

export interface AuthSessionResult {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

function toUserProfile(record: UserProfileRecord): UserProfile {
  return {
    id: record.id,
    email: record.email,
    username: record.username,
    displayName: record.displayName,
    avatarUrl: record.avatarUrl,
    bio: record.bio,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { code?: unknown; cause?: { code?: unknown } };
  return candidate.code === "23505" || candidate.cause?.code === "23505";
}

export async function registerUser(input: RegisterInput): Promise<AuthSessionResult> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedUsername = input.username.trim().toLowerCase();
  const displayName = input.displayName?.trim() || null;

  const existing = await findUserByEmailOrUsername(normalizedEmail, normalizedUsername);
  if (existing) {
    if (existing.email === normalizedEmail) {
      throw conflictError("EMAIL_ALREADY_EXISTS", "Email is already registered");
    }
    throw conflictError("USERNAME_ALREADY_EXISTS", "Username is already taken");
  }

  const passwordHash = await hashPassword(input.password);

  let created;
  try {
    created = await createUser({
      email: normalizedEmail,
      username: normalizedUsername,
      passwordHash,
      displayName,
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw conflictError("USER_ALREADY_EXISTS", "Email or username is already registered");
    }
    throw err;
  }

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(created.id),
    signRefreshToken({ userId: created.id, tokenVersion: created.tokenVersion }),
  ]);

  appLogger.info("User registered successfully", {
    module: "auth",
    action: "register",
    userId: created.id,
  });

  return {
    accessToken,
    refreshToken,
    user: toUserProfile(created),
  };
}

export async function loginUser(input: LoginInput): Promise<AuthSessionResult> {
  const normalizedIdentifier = input.identifier.trim().toLowerCase();
  const user = await findUserByIdentifier(normalizedIdentifier);

  if (!user) {
    appLogger.warn("Login failed: user not found", {
      module: "auth",
      action: "login",
      userId: null,
    });
    throw unauthorizedError("Invalid credentials");
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
  if (!isPasswordValid) {
    appLogger.warn("Login failed: invalid password", {
      module: "auth",
      action: "login",
      userId: user.id,
    });
    throw unauthorizedError("Invalid credentials");
  }

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken(user.id),
    signRefreshToken({ userId: user.id, tokenVersion: user.tokenVersion }),
  ]);

  appLogger.info("User logged in successfully", {
    module: "auth",
    action: "login",
    userId: user.id,
  });

  return {
    accessToken,
    refreshToken,
    user: toUserProfile(user),
  };
}

export async function refreshUserSession(
  refreshToken: string | undefined,
): Promise<AuthSessionResult> {
  if (!refreshToken) {
    appLogger.warn("Token refresh rejected: missing refresh cookie", {
      module: "auth",
      action: "refresh",
      userId: null,
    });
    throw unauthorizedError("Refresh token is missing");
  }

  let payload;
  try {
    payload = await verifyRefreshToken(refreshToken);
  } catch {
    appLogger.warn("Token refresh rejected: invalid or expired refresh token", {
      module: "auth",
      action: "refresh",
      userId: null,
    });
    throw unauthorizedError("Invalid or expired refresh token");
  }

  const user = await findUserAuthById(payload.sub);
  if (!user || user.tokenVersion !== payload.tokenVersion) {
    appLogger.warn("Token refresh rejected: token version mismatch or user missing", {
      module: "auth",
      action: "refresh",
      userId: payload.sub,
    });
    throw unauthorizedError("Session has been revoked");
  }

  const [accessToken, nextRefreshToken] = await Promise.all([
    signAccessToken(user.id),
    signRefreshToken({ userId: user.id, tokenVersion: user.tokenVersion }),
  ]);

  appLogger.info("Session refreshed successfully", {
    module: "auth",
    action: "refresh",
    userId: user.id,
  });

  return {
    accessToken,
    refreshToken: nextRefreshToken,
    user: toUserProfile(user),
  };
}

export async function logoutUser(params: {
  userId?: string | null;
  refreshToken?: string;
}): Promise<void> {
  let resolvedUserId = params.userId ?? null;

  if (!resolvedUserId && params.refreshToken) {
    try {
      const payload = await verifyRefreshToken(params.refreshToken);
      resolvedUserId = payload.sub;
    } catch {
      resolvedUserId = null;
    }
  }

  if (resolvedUserId) {
    await incrementUserTokenVersion(resolvedUserId);
  }

  appLogger.info("User logged out and refresh tokens revoked", {
    module: "auth",
    action: "logout",
    userId: resolvedUserId,
  });
}

export async function getCurrentUserProfile(userId: string): Promise<UserProfile> {
  const user = await findUserProfileById(userId);
  if (!user) {
    appLogger.warn("Current user lookup failed: user not found", {
      module: "auth",
      action: "me",
      userId,
    });
    throw unauthorizedError("User not found");
  }

  return toUserProfile(user);
}
