import type { BookshelfStatus, ChapterStatus, NovelStatus } from "@repo/contracts";
import { and, count, desc, eq, ne, or, type SQL } from "drizzle-orm";
import { getDb, schema } from "../../infrastructure/db/index.js";
import { derivedNovelCoverUrl } from "../novels/repository.js";

export interface BookshelfWithNovelRecord {
  id: string;
  userId: string;
  novelId: string;
  status: BookshelfStatus;
  createdAt: Date;
  updatedAt: Date;
  novel: {
    id: string;
    authorId: string;
    title: string;
    slug: string;
    synopsis: string | null;
    coverUrl: string | null;
    status: NovelStatus;
    createdAt: Date;
    updatedAt: Date;
  };
}

export interface ReadingProgressWithSnippetsRecord {
  id: string;
  userId: string;
  novelId: string;
  chapterId: string;
  scrollOffset: number;
  updatedAt: Date;
  novel: {
    id: string;
    title: string;
    slug: string;
    coverUrl: string | null;
    status: NovelStatus;
  };
  chapter: {
    id: string;
    title: string;
    slug: string;
    orderIndex: number;
  };
}

export interface ReadableNovelRecord {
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

export interface ChapterValidationRecord {
  id: string;
  novelId: string;
  title: string;
  slug: string;
  orderIndex: number;
  status: ChapterStatus;
}

function readableNovelCondition(userId: string): SQL {
  return or(
    ne(schema.novels.status, "draft"),
    eq(schema.novels.authorId, userId),
  )!;
}

export async function findNovelForLibrary(
  novelId: string,
): Promise<ReadableNovelRecord | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.novels.id,
      authorId: schema.novels.authorId,
      title: schema.novels.title,
      slug: schema.novels.slug,
      synopsis: schema.novels.synopsis,
      coverUrl: derivedNovelCoverUrl,
      status: schema.novels.status,
      createdAt: schema.novels.createdAt,
      updatedAt: schema.novels.updatedAt,
    })
    .from(schema.novels)
    .where(eq(schema.novels.id, novelId))
    .limit(1);

  return rows[0] ?? null;
}

export async function findChapterForProgress(
  chapterId: string,
): Promise<ChapterValidationRecord | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.chapters.id,
      novelId: schema.chapters.novelId,
      title: schema.chapters.title,
      slug: schema.chapters.slug,
      orderIndex: schema.chapters.orderIndex,
      status: schema.chapters.status,
    })
    .from(schema.chapters)
    .where(eq(schema.chapters.id, chapterId))
    .limit(1);

  return rows[0] ?? null;
}

export async function listBookshelfRecords(params: {
  userId: string;
  page: number;
  limit: number;
  status?: BookshelfStatus;
}): Promise<{ items: BookshelfWithNovelRecord[]; total: number }> {
  const db = getDb();
  const conditions: SQL[] = [
    eq(schema.bookshelves.userId, params.userId),
    readableNovelCondition(params.userId),
  ];

  if (params.status) {
    conditions.push(eq(schema.bookshelves.status, params.status));
  }

  const whereClause = and(...conditions);
  const offset = (params.page - 1) * params.limit;

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: schema.bookshelves.id,
        userId: schema.bookshelves.userId,
        novelId: schema.bookshelves.novelId,
        status: schema.bookshelves.status,
        createdAt: schema.bookshelves.createdAt,
        updatedAt: schema.bookshelves.updatedAt,
        novelIdRef: schema.novels.id,
        novelAuthorId: schema.novels.authorId,
        novelTitle: schema.novels.title,
        novelSlug: schema.novels.slug,
        novelSynopsis: schema.novels.synopsis,
        novelCoverUrl: derivedNovelCoverUrl,
        novelStatus: schema.novels.status,
        novelCreatedAt: schema.novels.createdAt,
        novelUpdatedAt: schema.novels.updatedAt,
      })
      .from(schema.bookshelves)
      .innerJoin(schema.novels, eq(schema.bookshelves.novelId, schema.novels.id))
      .where(whereClause)
      .orderBy(desc(schema.bookshelves.updatedAt))
      .limit(params.limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(schema.bookshelves)
      .innerJoin(schema.novels, eq(schema.bookshelves.novelId, schema.novels.id))
      .where(whereClause),
  ]);

  const items: BookshelfWithNovelRecord[] = rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    novelId: row.novelId,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    novel: {
      id: row.novelIdRef,
      authorId: row.novelAuthorId,
      title: row.novelTitle,
      slug: row.novelSlug,
      synopsis: row.novelSynopsis,
      coverUrl: row.novelCoverUrl,
      status: row.novelStatus,
      createdAt: row.novelCreatedAt,
      updatedAt: row.novelUpdatedAt,
    },
  }));

  return {
    items,
    total: Number(totalRows[0]?.total ?? 0),
  };
}

export async function upsertBookshelfRecord(params: {
  userId: string;
  novelId: string;
  status: BookshelfStatus;
}): Promise<{
  id: string;
  userId: string;
  novelId: string;
  status: BookshelfStatus;
  createdAt: Date;
  updatedAt: Date;
}> {
  const db = getDb();
  const now = new Date();

  const rows = await db
    .insert(schema.bookshelves)
    .values({
      userId: params.userId,
      novelId: params.novelId,
      status: params.status,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [schema.bookshelves.userId, schema.bookshelves.novelId],
      set: {
        status: params.status,
        updatedAt: now,
      },
    })
    .returning({
      id: schema.bookshelves.id,
      userId: schema.bookshelves.userId,
      novelId: schema.bookshelves.novelId,
      status: schema.bookshelves.status,
      createdAt: schema.bookshelves.createdAt,
      updatedAt: schema.bookshelves.updatedAt,
    });

  const record = rows[0];
  if (!record) {
    throw new Error("Failed to upsert bookshelf record");
  }

  return record;
}

export async function deleteBookshelfRecord(
  userId: string,
  novelId: string,
): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .delete(schema.bookshelves)
    .where(
      and(
        eq(schema.bookshelves.userId, userId),
        eq(schema.bookshelves.novelId, novelId),
      ),
    )
    .returning({ id: schema.bookshelves.id });

  return rows.length > 0;
}

export async function listReadingProgressRecords(params: {
  userId: string;
  page: number;
  limit: number;
}): Promise<{ items: ReadingProgressWithSnippetsRecord[]; total: number }> {
  const db = getDb();
  const whereClause = and(
    eq(schema.readingProgress.userId, params.userId),
    readableNovelCondition(params.userId),
    eq(schema.chapters.status, "published"),
  );
  const offset = (params.page - 1) * params.limit;

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: schema.readingProgress.id,
        userId: schema.readingProgress.userId,
        novelId: schema.readingProgress.novelId,
        chapterId: schema.readingProgress.chapterId,
        scrollOffset: schema.readingProgress.scrollOffset,
        updatedAt: schema.readingProgress.updatedAt,
        novelIdRef: schema.novels.id,
        novelTitle: schema.novels.title,
        novelSlug: schema.novels.slug,
        novelCoverUrl: derivedNovelCoverUrl,
        novelStatus: schema.novels.status,
        chapterIdRef: schema.chapters.id,
        chapterTitle: schema.chapters.title,
        chapterSlug: schema.chapters.slug,
        chapterOrderIndex: schema.chapters.orderIndex,
      })
      .from(schema.readingProgress)
      .innerJoin(schema.novels, eq(schema.readingProgress.novelId, schema.novels.id))
      .innerJoin(
        schema.chapters,
        eq(schema.readingProgress.chapterId, schema.chapters.id),
      )
      .where(whereClause)
      .orderBy(desc(schema.readingProgress.updatedAt))
      .limit(params.limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(schema.readingProgress)
      .innerJoin(schema.novels, eq(schema.readingProgress.novelId, schema.novels.id))
      .innerJoin(
        schema.chapters,
        eq(schema.readingProgress.chapterId, schema.chapters.id),
      )
      .where(whereClause),
  ]);

  const items: ReadingProgressWithSnippetsRecord[] = rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    novelId: row.novelId,
    chapterId: row.chapterId,
    scrollOffset: row.scrollOffset,
    updatedAt: row.updatedAt,
    novel: {
      id: row.novelIdRef,
      title: row.novelTitle,
      slug: row.novelSlug,
      coverUrl: row.novelCoverUrl,
      status: row.novelStatus,
    },
    chapter: {
      id: row.chapterIdRef,
      title: row.chapterTitle,
      slug: row.chapterSlug,
      orderIndex: row.chapterOrderIndex,
    },
  }));

  return {
    items,
    total: Number(totalRows[0]?.total ?? 0),
  };
}

export async function findReadingProgressRecord(
  userId: string,
  novelId: string,
): Promise<ReadingProgressWithSnippetsRecord | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.readingProgress.id,
      userId: schema.readingProgress.userId,
      novelId: schema.readingProgress.novelId,
      chapterId: schema.readingProgress.chapterId,
      scrollOffset: schema.readingProgress.scrollOffset,
      updatedAt: schema.readingProgress.updatedAt,
      novelIdRef: schema.novels.id,
      novelTitle: schema.novels.title,
      novelSlug: schema.novels.slug,
      novelCoverUrl: derivedNovelCoverUrl,
      novelStatus: schema.novels.status,
      chapterIdRef: schema.chapters.id,
      chapterTitle: schema.chapters.title,
      chapterSlug: schema.chapters.slug,
      chapterOrderIndex: schema.chapters.orderIndex,
    })
    .from(schema.readingProgress)
    .innerJoin(schema.novels, eq(schema.readingProgress.novelId, schema.novels.id))
    .innerJoin(
      schema.chapters,
      eq(schema.readingProgress.chapterId, schema.chapters.id),
    )
    .where(
      and(
        eq(schema.readingProgress.userId, userId),
        eq(schema.readingProgress.novelId, novelId),
        readableNovelCondition(userId),
        eq(schema.chapters.status, "published"),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    userId: row.userId,
    novelId: row.novelId,
    chapterId: row.chapterId,
    scrollOffset: row.scrollOffset,
    updatedAt: row.updatedAt,
    novel: {
      id: row.novelIdRef,
      title: row.novelTitle,
      slug: row.novelSlug,
      coverUrl: row.novelCoverUrl,
      status: row.novelStatus,
    },
    chapter: {
      id: row.chapterIdRef,
      title: row.chapterTitle,
      slug: row.chapterSlug,
      orderIndex: row.chapterOrderIndex,
    },
  };
}

export async function upsertReadingProgressRecord(params: {
  userId: string;
  novelId: string;
  chapterId: string;
  scrollOffset: number;
}): Promise<{
  id: string;
  userId: string;
  novelId: string;
  chapterId: string;
  scrollOffset: number;
  updatedAt: Date;
}> {
  const db = getDb();
  const now = new Date();

  const rows = await db
    .insert(schema.readingProgress)
    .values({
      userId: params.userId,
      novelId: params.novelId,
      chapterId: params.chapterId,
      scrollOffset: params.scrollOffset,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [schema.readingProgress.userId, schema.readingProgress.novelId],
      set: {
        chapterId: params.chapterId,
        scrollOffset: params.scrollOffset,
        updatedAt: now,
      },
    })
    .returning({
      id: schema.readingProgress.id,
      userId: schema.readingProgress.userId,
      novelId: schema.readingProgress.novelId,
      chapterId: schema.readingProgress.chapterId,
      scrollOffset: schema.readingProgress.scrollOffset,
      updatedAt: schema.readingProgress.updatedAt,
    });

  const record = rows[0];
  if (!record) {
    throw new Error("Failed to upsert reading progress record");
  }

  return record;
}

export async function deleteReadingProgressRecord(
  userId: string,
  novelId: string,
): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .delete(schema.readingProgress)
    .where(
      and(
        eq(schema.readingProgress.userId, userId),
        eq(schema.readingProgress.novelId, novelId),
      ),
    )
    .returning({ id: schema.readingProgress.id });

  return rows.length > 0;
}
