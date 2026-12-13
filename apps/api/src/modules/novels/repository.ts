import type { NovelStatus } from "@repo/contracts";
import { and, asc, count, desc, eq, ilike, ne, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema } from "../../infrastructure/db/index.js";

/**
 * Correlated scalar subquery deriving a novel's representative coverUrl from its
 * Volume 1 (lowest order_index, tie-broken by earliest created_at). Avoids N+1 queries.
 */
export const derivedNovelCoverUrl = sql<string | null>`(
  SELECT v.cover_url
  FROM ${schema.volumes} AS v
  WHERE v.novel_id = ${schema.novels.id}
  ORDER BY v.order_index ASC, v.created_at ASC
  LIMIT 1
)`;

const novelTableColumns = {
  id: schema.novels.id,
  authorId: schema.novels.authorId,
  title: schema.novels.title,
  slug: schema.novels.slug,
  synopsis: schema.novels.synopsis,
  status: schema.novels.status,
  createdAt: schema.novels.createdAt,
  updatedAt: schema.novels.updatedAt,
};

const novelColumns = {
  ...novelTableColumns,
  coverUrl: derivedNovelCoverUrl,
};

export interface NovelRecord {
  id: string;
  authorId: string;
  title: string;
  slug: string;
  synopsis: string | null;
  coverUrl: string | null;
  status: NovelStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface NovelOwnershipRecord {
  id: string;
  authorId: string;
  slug: string;
  status: NovelStatus;
}

export interface NovelDetailRecord extends NovelRecord {
  author: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
  totalChapters: number;
  totalWords: number;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

function buildSearchCondition(search: string | undefined): SQL | undefined {
  const trimmed = search?.trim();
  if (!trimmed) return undefined;
  const pattern = `%${escapeLikePattern(trimmed)}%`;
  return or(
    ilike(schema.novels.title, pattern),
    ilike(schema.novels.synopsis, pattern),
  );
}

export async function listPublicNovelRecords(params: {
  page: number;
  limit: number;
  status?: Exclude<NovelStatus, "draft">;
  authorId?: string;
  search?: string;
}): Promise<{ items: NovelRecord[]; total: number }> {
  const db = getDb();
  const conditions: SQL[] = [ne(schema.novels.status, "draft")];

  if (params.status) {
    conditions.push(eq(schema.novels.status, params.status));
  }
  if (params.authorId) {
    conditions.push(eq(schema.novels.authorId, params.authorId));
  }
  const searchCond = buildSearchCondition(params.search);
  if (searchCond) {
    conditions.push(searchCond);
  }

  const whereClause = and(...conditions);
  const offset = (params.page - 1) * params.limit;

  const [items, totalRows] = await Promise.all([
    db
      .select(novelColumns)
      .from(schema.novels)
      .where(whereClause)
      .orderBy(desc(schema.novels.updatedAt))
      .limit(params.limit)
      .offset(offset),
    db.select({ total: count() }).from(schema.novels).where(whereClause),
  ]);

  return {
    items,
    total: Number(totalRows[0]?.total ?? 0),
  };
}

export async function listStudioNovelRecords(params: {
  authorId: string;
  page: number;
  limit: number;
  status?: NovelStatus;
  search?: string;
}): Promise<{ items: NovelRecord[]; total: number }> {
  const db = getDb();
  const conditions: SQL[] = [eq(schema.novels.authorId, params.authorId)];

  if (params.status) {
    conditions.push(eq(schema.novels.status, params.status));
  }
  const searchCond = buildSearchCondition(params.search);
  if (searchCond) {
    conditions.push(searchCond);
  }

  const whereClause = and(...conditions);
  const offset = (params.page - 1) * params.limit;

  const [items, totalRows] = await Promise.all([
    db
      .select(novelColumns)
      .from(schema.novels)
      .where(whereClause)
      .orderBy(desc(schema.novels.updatedAt))
      .limit(params.limit)
      .offset(offset),
    db.select({ total: count() }).from(schema.novels).where(whereClause),
  ]);

  return {
    items,
    total: Number(totalRows[0]?.total ?? 0),
  };
}

async function getPublishedChapterStats(
  novelId: string,
): Promise<{ totalChapters: number; totalWords: number }> {
  const db = getDb();
  const rows = await db
    .select({
      totalChapters: sql<number>`count(*)::int`,
      totalWords: sql<number>`coalesce(sum(${schema.chapters.wordCount}), 0)::int`,
    })
    .from(schema.chapters)
    .where(
      and(
        eq(schema.chapters.novelId, novelId),
        eq(schema.chapters.status, "published"),
      ),
    );

  return {
    totalChapters: Number(rows[0]?.totalChapters ?? 0),
    totalWords: Number(rows[0]?.totalWords ?? 0),
  };
}

export async function findNovelDetailBySlug(
  slug: string,
): Promise<NovelDetailRecord | null> {
  const db = getDb();
  const rows = await db
    .select({
      ...novelColumns,
      authorIdRef: schema.users.id,
      authorUsername: schema.users.username,
      authorDisplayName: schema.users.displayName,
      authorAvatarUrl: schema.users.avatarUrl,
    })
    .from(schema.novels)
    .innerJoin(schema.users, eq(schema.novels.authorId, schema.users.id))
    .where(eq(schema.novels.slug, slug))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const stats = await getPublishedChapterStats(row.id);

  return {
    id: row.id,
    authorId: row.authorId,
    title: row.title,
    slug: row.slug,
    synopsis: row.synopsis,
    coverUrl: row.coverUrl,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: {
      id: row.authorIdRef,
      username: row.authorUsername,
      displayName: row.authorDisplayName,
      avatarUrl: row.authorAvatarUrl,
    },
    totalChapters: stats.totalChapters,
    totalWords: stats.totalWords,
  };
}

export async function findNovelDetailById(
  novelId: string,
): Promise<NovelDetailRecord | null> {
  const db = getDb();
  const rows = await db
    .select({
      ...novelColumns,
      authorIdRef: schema.users.id,
      authorUsername: schema.users.username,
      authorDisplayName: schema.users.displayName,
      authorAvatarUrl: schema.users.avatarUrl,
    })
    .from(schema.novels)
    .innerJoin(schema.users, eq(schema.novels.authorId, schema.users.id))
    .where(eq(schema.novels.id, novelId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const stats = await getPublishedChapterStats(row.id);

  return {
    id: row.id,
    authorId: row.authorId,
    title: row.title,
    slug: row.slug,
    synopsis: row.synopsis,
    coverUrl: row.coverUrl,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    author: {
      id: row.authorIdRef,
      username: row.authorUsername,
      displayName: row.authorDisplayName,
      avatarUrl: row.authorAvatarUrl,
    },
    totalChapters: stats.totalChapters,
    totalWords: stats.totalWords,
  };
}

export async function findNovelOwnershipById(
  novelId: string,
): Promise<NovelOwnershipRecord | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.novels.id,
      authorId: schema.novels.authorId,
      slug: schema.novels.slug,
      status: schema.novels.status,
    })
    .from(schema.novels)
    .where(eq(schema.novels.id, novelId))
    .limit(1);

  return rows[0] ?? null;
}

export async function findNovelBySlug(
  slug: string,
): Promise<{ id: string; slug: string } | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.novels.id,
      slug: schema.novels.slug,
    })
    .from(schema.novels)
    .where(eq(schema.novels.slug, slug))
    .limit(1);

  return rows[0] ?? null;
}

async function findPrimaryVolumeCoverUrl(novelId: string): Promise<string | null> {
  const db = getDb();
  const rows = await db
    .select({ coverUrl: schema.volumes.coverUrl })
    .from(schema.volumes)
    .where(eq(schema.volumes.novelId, novelId))
    .orderBy(asc(schema.volumes.orderIndex), asc(schema.volumes.createdAt))
    .limit(1);

  return rows[0]?.coverUrl ?? null;
}

export async function createNovelRecord(params: {
  authorId: string;
  title: string;
  slug: string;
  synopsis: string | null;
  status: NovelStatus;
}): Promise<NovelRecord> {
  const db = getDb();
  const rows = await db
    .insert(schema.novels)
    .values({
      authorId: params.authorId,
      title: params.title,
      slug: params.slug,
      synopsis: params.synopsis,
      status: params.status,
    })
    .returning(novelTableColumns);

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create novel record");
  }

  return {
    ...created,
    coverUrl: null,
  };
}

export async function updateNovelRecord(
  novelId: string,
  patch: {
    title?: string;
    slug?: string;
    synopsis?: string | null;
    status?: NovelStatus;
  },
): Promise<NovelRecord | null> {
  const db = getDb();
  const rows = await db
    .update(schema.novels)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(eq(schema.novels.id, novelId))
    .returning(novelTableColumns);

  const updated = rows[0];
  if (!updated) {
    return null;
  }

  const coverUrl = await findPrimaryVolumeCoverUrl(novelId);
  return {
    ...updated,
    coverUrl,
  };
}

export async function deleteNovelRecord(novelId: string): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .delete(schema.novels)
    .where(eq(schema.novels.id, novelId))
    .returning({ id: schema.novels.id });

  return rows.length > 0;
}
