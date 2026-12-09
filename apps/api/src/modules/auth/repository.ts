import { eq, or, sql } from "drizzle-orm";
import { getDb, schema } from "../../infrastructure/db/index.js";

const userProfileColumns = {
  id: schema.users.id,
  email: schema.users.email,
  username: schema.users.username,
  displayName: schema.users.displayName,
  avatarUrl: schema.users.avatarUrl,
  bio: schema.users.bio,
  createdAt: schema.users.createdAt,
  updatedAt: schema.users.updatedAt,
};

const userAuthColumns = {
  ...userProfileColumns,
  passwordHash: schema.users.passwordHash,
  tokenVersion: schema.users.tokenVersion,
};

export interface UserProfileRecord {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserAuthRecord extends UserProfileRecord {
  passwordHash: string;
  tokenVersion: number;
}

export async function findUserByEmailOrUsername(
  email: string,
  username: string,
): Promise<{ id: string; email: string; username: string } | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.users.id,
      email: schema.users.email,
      username: schema.users.username,
    })
    .from(schema.users)
    .where(or(eq(schema.users.email, email), eq(schema.users.username, username)))
    .limit(1);

  return rows[0] ?? null;
}

export async function findUserByIdentifier(
  identifier: string,
): Promise<UserAuthRecord | null> {
  const db = getDb();
  const rows = await db
    .select(userAuthColumns)
    .from(schema.users)
    .where(
      or(
        eq(schema.users.email, identifier),
        eq(schema.users.username, identifier),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function findUserAuthById(
  userId: string,
): Promise<UserAuthRecord | null> {
  const db = getDb();
  const rows = await db
    .select(userAuthColumns)
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  return rows[0] ?? null;
}

export async function findUserProfileById(
  userId: string,
): Promise<UserProfileRecord | null> {
  const db = getDb();
  const rows = await db
    .select(userProfileColumns)
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  return rows[0] ?? null;
}

export async function createUser(params: {
  email: string;
  username: string;
  passwordHash: string;
  displayName: string | null;
}): Promise<UserAuthRecord> {
  const db = getDb();
  const rows = await db
    .insert(schema.users)
    .values({
      email: params.email,
      username: params.username,
      passwordHash: params.passwordHash,
      displayName: params.displayName,
    })
    .returning(userAuthColumns);

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create user record");
  }

  return created;
}

export async function incrementUserTokenVersion(
  userId: string,
): Promise<number | null> {
  const db = getDb();
  const rows = await db
    .update(schema.users)
    .set({
      tokenVersion: sql`${schema.users.tokenVersion} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(schema.users.id, userId))
    .returning({ tokenVersion: schema.users.tokenVersion });

  return rows[0]?.tokenVersion ?? null;
}
