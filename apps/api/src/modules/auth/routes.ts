import {
  authResponseSchema,
  loginInputSchema,
  logoutResponseSchema,
  meResponseSchema,
  refreshResponseSchema,
  registerInputSchema,
} from "@repo/contracts";
import type { Context } from "hono";
import { Hono } from "hono";
import { badRequestError } from "../../infrastructure/http/errors.js";
import {
  clearRefreshTokenCookie,
  getRefreshTokenCookie,
  setRefreshTokenCookie,
} from "../../infrastructure/security/cookies.js";
import { optionalAuth, requireAuth } from "./middleware.js";
import {
  getCurrentUserProfile,
  loginUser,
  logoutUser,
  refreshUserSession,
  registerUser,
} from "./service.js";

interface ZodSchemaLike<T> {
  safeParse(input: unknown):
    | { success: true; data: T }
    | { success: false; error: { flatten(): { fieldErrors: unknown; formErrors: unknown } } };
}

async function parseJsonBody<T>(c: Context, schema: ZodSchemaLike<T>): Promise<T> {
  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    throw badRequestError("Invalid JSON request body");
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    throw badRequestError("Invalid request payload", parsed.error.flatten());
  }

  return parsed.data;
}

export const authRoutes = new Hono()
  .post("/register", async (c) => {
    const input = await parseJsonBody(c, registerInputSchema);
    const result = await registerUser(input);

    setRefreshTokenCookie(c, result.refreshToken);

    const body = authResponseSchema.parse({
      accessToken: result.accessToken,
      user: result.user,
    });

    return c.json(body, 201);
  })
  .post("/login", async (c) => {
    const input = await parseJsonBody(c, loginInputSchema);
    const result = await loginUser(input);

    setRefreshTokenCookie(c, result.refreshToken);

    const body = authResponseSchema.parse({
      accessToken: result.accessToken,
      user: result.user,
    });

    return c.json(body, 200);
  })
  .post("/refresh", async (c) => {
    const refreshToken = getRefreshTokenCookie(c);

    try {
      const result = await refreshUserSession(refreshToken);

      setRefreshTokenCookie(c, result.refreshToken);

      const body = refreshResponseSchema.parse({
        accessToken: result.accessToken,
        user: result.user,
      });

      return c.json(body, 200);
    } catch (err) {
      clearRefreshTokenCookie(c);
      throw err;
    }
  })
  .post("/logout", optionalAuth, async (c) => {
    const refreshToken = getRefreshTokenCookie(c);

    await logoutUser({
      userId: c.get("userId"),
      refreshToken,
    });

    clearRefreshTokenCookie(c);

    const body = logoutResponseSchema.parse({ success: true });
    return c.json(body, 200);
  })
  .get("/me", requireAuth, async (c) => {
    const user = await getCurrentUserProfile(c.get("userId"));
    const body = meResponseSchema.parse({ user });
    return c.json(body, 200);
  });
