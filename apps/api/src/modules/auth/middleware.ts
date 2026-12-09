import { createMiddleware } from "hono/factory";
import { unauthorizedError } from "../../infrastructure/http/errors.js";
import { appLogger } from "../../infrastructure/logger.js";
import { verifyAccessToken } from "../../infrastructure/security/jwt.js";

export interface AuthUserContext {
  id: string;
}

export type AuthVariables = {
  userId: string;
  authUser: AuthUserContext;
};

export type OptionalAuthVariables = {
  userId: string | null;
  authUser: AuthUserContext | null;
};

function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, value] = authorizationHeader.trim().split(/\s+/, 2);
  if (!scheme || scheme.toLowerCase() !== "bearer" || !value) {
    return null;
  }

  return value;
}

export const requireAuth = createMiddleware<{ Variables: AuthVariables }>(
  async (c, next) => {
    const token = extractBearerToken(c.req.header("Authorization"));

    if (!token) {
      appLogger.warn("Protected request rejected: missing bearer token", {
        module: "auth",
        action: "requireAuth",
        userId: null,
        path: c.req.path,
      });
      throw unauthorizedError("Missing or invalid authorization header");
    }

    try {
      const payload = await verifyAccessToken(token);
      c.set("userId", payload.sub);
      c.set("authUser", { id: payload.sub });
    } catch {
      appLogger.warn("Protected request rejected: invalid or expired access token", {
        module: "auth",
        action: "requireAuth",
        userId: null,
        path: c.req.path,
      });
      throw unauthorizedError("Invalid or expired access token");
    }

    await next();
  },
);

export const optionalAuth = createMiddleware<{ Variables: OptionalAuthVariables }>(
  async (c, next) => {
    const token = extractBearerToken(c.req.header("Authorization"));

    if (!token) {
      c.set("userId", null);
      c.set("authUser", null);
      await next();
      return;
    }

    try {
      const payload = await verifyAccessToken(token);
      c.set("userId", payload.sub);
      c.set("authUser", { id: payload.sub });
    } catch {
      c.set("userId", null);
      c.set("authUser", null);
    }

    await next();
  },
);
