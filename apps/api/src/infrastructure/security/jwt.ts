import { SignJWT, jwtVerify } from "jose";
import { getJwtConfig } from "../config.js";

export interface AccessTokenPayload {
  sub: string;
  type: "access";
}

export interface RefreshTokenPayload {
  sub: string;
  tokenVersion: number;
  type: "refresh";
}

const textEncoder = new TextEncoder();

function encodeSecret(secret: string): Uint8Array {
  return textEncoder.encode(secret);
}

export async function signAccessToken(userId: string): Promise<string> {
  const config = getJwtConfig();

  return new SignJWT({ type: "access" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId)
    .setIssuer(config.issuer)
    .setIssuedAt()
    .setExpirationTime(config.accessExpiresIn)
    .sign(encodeSecret(config.accessSecret));
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  const config = getJwtConfig();

  const { payload } = await jwtVerify(token, encodeSecret(config.accessSecret), {
    algorithms: ["HS256"],
    issuer: config.issuer,
  });

  if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.type !== "access") {
    throw new Error("Invalid access token payload");
  }

  return {
    sub: payload.sub,
    type: "access",
  };
}

export async function signRefreshToken(params: {
  userId: string;
  tokenVersion: number;
}): Promise<string> {
  const config = getJwtConfig();

  return new SignJWT({
    type: "refresh",
    tokenVersion: params.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(params.userId)
    .setIssuer(config.issuer)
    .setIssuedAt()
    .setExpirationTime(config.refreshExpiresIn)
    .sign(encodeSecret(config.refreshSecret));
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
  const config = getJwtConfig();

  const { payload } = await jwtVerify(token, encodeSecret(config.refreshSecret), {
    algorithms: ["HS256"],
    issuer: config.issuer,
  });

  if (
    typeof payload.sub !== "string" ||
    payload.sub.length === 0 ||
    payload.type !== "refresh" ||
    typeof payload.tokenVersion !== "number" ||
    !Number.isInteger(payload.tokenVersion)
  ) {
    throw new Error("Invalid refresh token payload");
  }

  return {
    sub: payload.sub,
    tokenVersion: payload.tokenVersion,
    type: "refresh",
  };
}
