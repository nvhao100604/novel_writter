export type CookieSameSite = "Strict" | "Lax" | "None";

export interface JwtConfig {
  accessSecret: string;
  refreshSecret: string;
  accessExpiresIn: string;
  refreshExpiresIn: string;
  refreshMaxAgeSeconds: number;
  issuer: string;
}

export interface RefreshCookieConfig {
  name: string;
  httpOnly: true;
  path: "/api/auth";
  sameSite: CookieSameSite;
  secure: boolean;
  domain?: string;
  maxAge: number;
}

const DEFAULT_DEV_ACCESS_SECRET = "dev-access-secret-please-override-in-production-32b";
const DEFAULT_DEV_REFRESH_SECRET = "dev-refresh-secret-please-override-in-production-32b";
const DEFAULT_REFRESH_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
}

export function getCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS ?? process.env.CORS_ORIGIN ?? "http://localhost:3000";

  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0 && origin !== "*");
}

function parseDurationToSeconds(value: string, fallbackSeconds: number): number {
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }

  const match = /^(\d+)\s*([smhd])$/i.exec(trimmed);
  if (!match || !match[1] || !match[2]) {
    return fallbackSeconds;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  switch (unit) {
    case "s":
      return amount;
    case "m":
      return amount * 60;
    case "h":
      return amount * 60 * 60;
    case "d":
      return amount * 24 * 60 * 60;
    default:
      return fallbackSeconds;
  }
}

export function getJwtConfig(): JwtConfig {
  const isProd = isProductionRuntime();
  const accessSecret = process.env.JWT_ACCESS_SECRET?.trim();
  const refreshSecret = process.env.JWT_REFRESH_SECRET?.trim();

  if (isProd && (!accessSecret || accessSecret.length < 32)) {
    throw new Error("JWT_ACCESS_SECRET must be set and at least 32 characters in production");
  }

  if (isProd && (!refreshSecret || refreshSecret.length < 32)) {
    throw new Error("JWT_REFRESH_SECRET must be set and at least 32 characters in production");
  }

  const accessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN?.trim() || "15m";
  const refreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN?.trim() || "7d";
  const explicitMaxAge = process.env.REFRESH_COOKIE_MAX_AGE_SECONDS
    ? Number(process.env.REFRESH_COOKIE_MAX_AGE_SECONDS)
    : undefined;
  const refreshMaxAgeSeconds =
    explicitMaxAge && Number.isFinite(explicitMaxAge) && explicitMaxAge > 0
      ? Math.floor(explicitMaxAge)
      : parseDurationToSeconds(refreshExpiresIn, DEFAULT_REFRESH_MAX_AGE_SECONDS);

  return {
    accessSecret: accessSecret || DEFAULT_DEV_ACCESS_SECRET,
    refreshSecret: refreshSecret || DEFAULT_DEV_REFRESH_SECRET,
    accessExpiresIn,
    refreshExpiresIn,
    refreshMaxAgeSeconds,
    issuer: process.env.JWT_ISSUER?.trim() || "novel-platform-api",
  };
}

function parseSameSite(raw: string | undefined, isProd: boolean): CookieSameSite {
  if (!raw) {
    return isProd ? "None" : "Lax";
  }

  const normalized = raw.trim().toLowerCase();
  if (normalized === "none") return "None";
  if (normalized === "strict") return "Strict";
  if (normalized === "lax") return "Lax";

  return isProd ? "None" : "Lax";
}

function parseBooleanEnv(raw: string | undefined): boolean | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") return true;
  if (normalized === "false" || normalized === "0") return false;
  return undefined;
}

export function getRefreshCookieConfig(): RefreshCookieConfig {
  const isProd = isProductionRuntime();
  const sameSite = parseSameSite(process.env.COOKIE_SAME_SITE, isProd);
  const explicitSecure = parseBooleanEnv(process.env.COOKIE_SECURE);
  // Browsers require Secure=true whenever SameSite=None.
  const secure = sameSite === "None" ? true : (explicitSecure ?? isProd);
  const domain = process.env.COOKIE_DOMAIN?.trim() || undefined;
  const { refreshMaxAgeSeconds } = getJwtConfig();

  return {
    name: process.env.REFRESH_COOKIE_NAME?.trim() || "refresh_token",
    httpOnly: true,
    path: "/api/auth",
    sameSite,
    secure,
    domain,
    maxAge: refreshMaxAgeSeconds,
  };
}
