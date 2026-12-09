import type { ChapterStatus, EditorDocument, NovelStatus } from "@repo/contracts";
import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "../../infrastructure/db/index.js";

const chapterSummaryColumns = {
  id: schema.chapters.id,
  novelId: schema.chapters.novelId,
  volumeId: schema.chapters.volumeId,
  title: schema.chapters.title,
  slug: schema.chapters.slug,
  orderIndex: schema.chapters.orderIndex,
  wordCount: schema.chapters.wordCount,
  status: schema.chapters.status,
  publishedAt: schema.chapters.publishedAt,
  createdAt: schema.chapters.createdAt,
  updatedAt: schema.chapters.updatedAt,
};

const chapterDetailColumns = {
  ...chapterSummaryColumns,
  draftContent: schema.chapters.draftContent,
  publishedContent: schema.chapters.publishedContent,
};

const chapterReaderColumns = {
  id: schema.chapters.id,
  novelId: schema.chapters.novelId,
  volumeId: schema.chapters.volumeId,
  title: schema.chapters.title,
  slug: schema.chapters.slug,
  wordCount: schema.chapters.wordCount,
  publishedContent: schema.chapters.publishedContent,
  publishedAt: schema.chapters.publishedAt,
};

export interface ChapterSummaryRecord {
  id: string;
  novelId: string;
  volumeId: string | null;
  title: string;
  slug: string;
  orderIndex: number;
  wordCount: number;
  status: ChapterStatus;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChapterDetailRecord extends ChapterSummaryRecord {
  draftContent: EditorDocument;
  publishedContent: EditorDocument | null;
}

export interface ChapterReaderRecord {
  id: string;
  novelId: string;
  volumeId: string | null;
  title: string;
  slug: string;
  wordCount: number;
  publishedContent: EditorDocument | null;
  publishedAt: Date | null;
}

export interface ChapterNavRecord {
  id: string;
  slug: string;
  title: string;
}

function isServerlessDriver(): boolean {
  return process.env.DB_DRIVER === "serverless" || process.env.VERCEL === "1";
}

function chapterOrderBy() {
  return [
    sql`${schema.volumes.orderIndex} ASC NULLS LAST`,
    sql`${schema.volumes.createdAt} ASC NULLS LAST`,
    asc(schema.chapters.orderIndex),
    asc(schema.chapters.createdAt),
  ];
}

export async function findNovelForPublicChaptersBySlug(
  slug: string,
): Promise<{ id: string; authorId: string; status: NovelStatus } | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.novels.id,
      authorId: schema.novels.authorId,
      status: schema.novels.status,
    })
    .from(schema.novels)
    .where(eq(schema.novels.slug, slug))
    .limit(1);

  return rows[0] ?? null;
}

export async function listPublishedChapterRecords(
  novelId: string,
): Promise<ChapterSummaryRecord[]> {
  const db = getDb();
  return db
    .select(chapterSummaryColumns)
    .from(schema.chapters)
    .leftJoin(schema.volumes, eq(schema.chapters.volumeId, schema.volumes.id))
    .where(
      and(
        eq(schema.chapters.novelId, novelId),
        eq(schema.chapters.status, "published"),
      ),
    )
    .orderBy(...chapterOrderBy());
}

export async function listPublishedChapterNavRecords(
  novelId: string,
): Promise<ChapterNavRecord[]> {
  const db = getDb();
  return db
    .select({
      id: schema.chapters.id,
      slug: schema.chapters.slug,
      title: schema.chapters.title,
    })
    .from(schema.chapters)
    .leftJoin(schema.volumes, eq(schema.chapters.volumeId, schema.volumes.id))
    .where(
      and(
        eq(schema.chapters.novelId, novelId),
        eq(schema.chapters.status, "published"),
      ),
    )
    .orderBy(...chapterOrderBy());
}

export async function findPublishedChapterReaderRecord(
  novelId: string,
  chapterSlug: string,
): Promise<ChapterReaderRecord | null> {
  const db = getDb();
  const rows = await db
    .select(chapterReaderColumns)
    .from(schema.chapters)
    .where(
      and(
        eq(schema.chapters.novelId, novelId),
        eq(schema.chapters.slug, chapterSlug),
        eq(schema.chapters.status, "published"),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function listStudioChapterRecords(
  novelId: string,
): Promise<ChapterSummaryRecord[]> {
  const db = getDb();
  return db
    .select(chapterSummaryColumns)
    .from(schema.chapters)
    .leftJoin(schema.volumes, eq(schema.chapters.volumeId, schema.volumes.id))
    .where(eq(schema.chapters.novelId, novelId))
    .orderBy(...chapterOrderBy());
}

export async function findChapterDetailRecord(
  chapterId: string,
  novelId: string,
): Promise<ChapterDetailRecord | null> {
  const db = getDb();
  const rows = await db
    .select(chapterDetailColumns)
    .from(schema.chapters)
    .where(
      and(
        eq(schema.chapters.id, chapterId),
        eq(schema.chapters.novelId, novelId),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function findChapterSummaryRecord(
  chapterId: string,
  novelId: string,
): Promise<ChapterSummaryRecord | null> {
  const db = getDb();
  const rows = await db
    .select(chapterSummaryColumns)
    .from(schema.chapters)
    .where(
      and(
        eq(schema.chapters.id, chapterId),
        eq(schema.chapters.novelId, novelId),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function findChapterBySlugInNovel(
  novelId: string,
  slug: string,
): Promise<{ id: string; slug: string } | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: schema.chapters.id,
      slug: schema.chapters.slug,
    })
    .from(schema.chapters)
    .where(
      and(
        eq(schema.chapters.novelId, novelId),
        eq(schema.chapters.slug, slug),
      ),
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function getNextChapterOrderIndex(novelId: string): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({
      maxOrder: sql<number | null>`max(${schema.chapters.orderIndex})`,
    })
    .from(schema.chapters)
    .where(eq(schema.chapters.novelId, novelId));

  const maxOrder = rows[0]?.maxOrder;
  return maxOrder === null || maxOrder === undefined ? 0 : Number(maxOrder) + 1;
}

export async function createChapterRecord(params: {
  novelId: string;
  volumeId: string | null;
  title: string;
  slug: string;
  orderIndex: number;
}): Promise<ChapterDetailRecord> {
  const db = getDb();
  const rows = await db
    .insert(schema.chapters)
    .values({
      novelId: params.novelId,
      volumeId: params.volumeId,
      title: params.title,
      slug: params.slug,
      orderIndex: params.orderIndex,
    })
    .returning(chapterDetailColumns);

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create chapter record");
  }

  return created;
}

export async function updateChapterMetaRecord(
  chapterId: string,
  novelId: string,
  patch: {
    title?: string;
    slug?: string;
    volumeId?: string | null;
    orderIndex?: number;
  },
): Promise<ChapterSummaryRecord | null> {
  const db = getDb();
  const rows = await db
    .update(schema.chapters)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.chapters.id, chapterId),
        eq(schema.chapters.novelId, novelId),
      ),
    )
    .returning(chapterSummaryColumns);

  return rows[0] ?? null;
}

export async function saveChapterDraftRecord(
  chapterId: string,
  novelId: string,
  params: {
    draftContent: EditorDocument;
    wordCount?: number;
  },
): Promise<ChapterDetailRecord | null> {
  const db = getDb();
  const setValues: {
    draftContent: EditorDocument;
    wordCount?: number;
    updatedAt: Date;
  } = {
    draftContent: params.draftContent,
    updatedAt: new Date(),
  };

  if (params.wordCount !== undefined) {
    setValues.wordCount = params.wordCount;
  }

  const rows = await db
    .update(schema.chapters)
    .set(setValues)
    .where(
      and(
        eq(schema.chapters.id, chapterId),
        eq(schema.chapters.novelId, novelId),
      ),
    )
    .returning(chapterDetailColumns);

  return rows[0] ?? null;
}

export async function publishChapterRecord(
  chapterId: string,
  novelId: string,
  params: {
    publishedContent: EditorDocument;
    wordCount: number;
    publishedAt: Date;
  },
): Promise<ChapterDetailRecord | null> {
  const db = getDb();
  const rows = await db
    .update(schema.chapters)
    .set({
      publishedContent: params.publishedContent,
      wordCount: params.wordCount,
      status: "published",
      publishedAt: params.publishedAt,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.chapters.id, chapterId),
        eq(schema.chapters.novelId, novelId),
      ),
    )
    .returning(chapterDetailColumns);

  return rows[0] ?? null;
}

export async function unpublishChapterRecord(
  chapterId: string,
  novelId: string,
): Promise<ChapterDetailRecord | null> {
  const db = getDb();
  const rows = await db
    .update(schema.chapters)
    .set({
      status: "draft",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.chapters.id, chapterId),
        eq(schema.chapters.novelId, novelId),
      ),
    )
    .returning(chapterDetailColumns);

  return rows[0] ?? null;
}

export async function reorderChapterRecords(
  novelId: string,
  chapterIds: string[],
): Promise<ChapterSummaryRecord[]> {
  const db = getDb();
  const now = new Date();

  if (isServerlessDriver()) {
    const valuesTuples = sql.join(
      chapterIds.map((id, index) => sql`(${id}::uuid, ${index}::int)`),
      sql`, `,
    );
    await db.execute(sql`
      UPDATE ${schema.chapters} AS c
      SET order_index = ordered.order_index,
          updated_at = ${now}
      FROM (VALUES ${valuesTuples}) AS ordered(id, order_index)
      WHERE c.id = ordered.id
        AND c.novel_id = ${novelId}::uuid
    `);
  } else {
    await db.transaction(async (tx) => {
      for (let index = 0; index < chapterIds.length; index++) {
        const chapterId = chapterIds[index];
        if (!chapterId) continue;

        await tx
          .update(schema.chapters)
          .set({
            orderIndex: index,
            updatedAt: now,
          })
          .where(
            and(
              eq(schema.chapters.id, chapterId),
              eq(schema.chapters.novelId, novelId),
            ),
          );
      }
    });
  }

  return listStudioChapterRecords(novelId);
}

export async function deleteChapterRecord(
  chapterId: string,
  novelId: string,
): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .delete(schema.chapters)
    .where(
      and(
        eq(schema.chapters.id, chapterId),
        eq(schema.chapters.novelId, novelId),
      ),
    )
    .returning({ id: schema.chapters.id });

  return rows.length > 0;
}
