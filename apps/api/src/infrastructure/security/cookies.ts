import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { getRefreshCookieConfig } from "../config.js";

export function setRefreshTokenCookie(c: Context, refreshToken: string): void {
  const config = getRefreshCookieConfig();

  setCookie(c, config.name, refreshToken, {
    httpOnly: config.httpOnly,
    path: config.path,
    sameSite: config.sameSite,
    secure: config.secure,
    maxAge: config.maxAge,
    ...(config.domain ? { domain: config.domain } : {}),
  });
}

export function getRefreshTokenCookie(c: Context): string | undefined {
  const config = getRefreshCookieConfig();
  return getCookie(c, config.name);
}

export function clearRefreshTokenCookie(c: Context): void {
  const config = getRefreshCookieConfig();

  deleteCookie(c, config.name, {
    httpOnly: config.httpOnly,
    path: config.path,
    sameSite: config.sameSite,
    secure: config.secure,
    ...(config.domain ? { domain: config.domain } : {}),
  });
}
