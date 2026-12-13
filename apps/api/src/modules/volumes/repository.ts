import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "../../infrastructure/db/index.js";

const volumeColumns = {
  id: schema.volumes.id,
  novelId: schema.volumes.novelId,
  title: schema.volumes.title,
  coverUrl: schema.volumes.coverUrl,
  orderIndex: schema.volumes.orderIndex,
  createdAt: schema.volumes.createdAt,
  updatedAt: schema.volumes.updatedAt,
};

export interface VolumeRecord {
  id: string;
  novelId: string;
  title: string;
  coverUrl: string | null;
  orderIndex: number;
  createdAt: Date;
  updatedAt: Date;
}

function isServerlessDriver(): boolean {
  return process.env.DB_DRIVER === "serverless" || process.env.VERCEL === "1";
}

export async function listVolumeRecordsByNovelId(
  novelId: string,
): Promise<VolumeRecord[]> {
  const db = getDb();
  return db
    .select(volumeColumns)
    .from(schema.volumes)
    .where(eq(schema.volumes.novelId, novelId))
    .orderBy(asc(schema.volumes.orderIndex), asc(schema.volumes.createdAt));
}

export async function findVolumeRecordById(
  volumeId: string,
): Promise<VolumeRecord | null> {
  const db = getDb();
  const rows = await db
    .select(volumeColumns)
    .from(schema.volumes)
    .where(eq(schema.volumes.id, volumeId))
    .limit(1);

  return rows[0] ?? null;
}

export async function getNextVolumeOrderIndex(novelId: string): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({
      maxOrder: sql<number | null>`max(${schema.volumes.orderIndex})`,
    })
    .from(schema.volumes)
    .where(eq(schema.volumes.novelId, novelId));

  const maxOrder = rows[0]?.maxOrder;
  return maxOrder === null || maxOrder === undefined ? 0 : Number(maxOrder) + 1;
}

export async function createVolumeRecord(params: {
  novelId: string;
  title: string;
  coverUrl: string | null;
  orderIndex: number;
}): Promise<VolumeRecord> {
  const db = getDb();
  const rows = await db
    .insert(schema.volumes)
    .values({
      novelId: params.novelId,
      title: params.title,
      coverUrl: params.coverUrl,
      orderIndex: params.orderIndex,
    })
    .returning(volumeColumns);

  const created = rows[0];
  if (!created) {
    throw new Error("Failed to create volume record");
  }

  return created;
}

export async function updateVolumeRecord(
  volumeId: string,
  novelId: string,
  patch: {
    title?: string;
    coverUrl?: string | null;
    orderIndex?: number;
  },
): Promise<VolumeRecord | null> {
  const db = getDb();
  const rows = await db
    .update(schema.volumes)
    .set({
      ...patch,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(schema.volumes.id, volumeId),
        eq(schema.volumes.novelId, novelId),
      ),
    )
    .returning(volumeColumns);

  return rows[0] ?? null;
}

export async function reorderVolumeRecords(
  novelId: string,
  volumeIds: string[],
): Promise<VolumeRecord[]> {
  const db = getDb();
  const now = new Date();
  const valuesTuples = sql.join(
    volumeIds.map((id, index) => sql`(${id}::uuid, ${index}::int)`),
    sql`, `,
  );

  const updateQuery = sql`
    UPDATE ${schema.volumes} AS v
    SET order_index = ordered.order_index,
        updated_at = ${now}
    FROM (VALUES ${valuesTuples}) AS ordered(id, order_index)
    WHERE v.id = ordered.id
      AND v.novel_id = ${novelId}::uuid
  `;

  if (isServerlessDriver()) {
    await db.execute(updateQuery);
  } else {
    await db.transaction(async (tx) => {
      await tx.execute(updateQuery);
    });
  }

  return listVolumeRecordsByNovelId(novelId);
}

export async function deleteVolumeRecord(
  volumeId: string,
  novelId: string,
): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .delete(schema.volumes)
    .where(
      and(
        eq(schema.volumes.id, volumeId),
        eq(schema.volumes.novelId, novelId),
      ),
    )
    .returning({ id: schema.volumes.id });

  return rows.length > 0;
}
