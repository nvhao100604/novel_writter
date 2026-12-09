import { neon } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzleNode } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import pg from "pg";
import { schema } from "./schema.js";

const { Pool } = pg;

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

let cachedDb: Database | null = null;
let cachedPool: pg.Pool | null = null;

function isServerlessRuntime(): boolean {
  return process.env.DB_DRIVER === "serverless" || process.env.VERCEL === "1";
}

export function createDb(connectionString?: string): Database {
  // Application traffic uses the pooled DATABASE_URL (with -pooler on Neon).
  const url =
    connectionString ??
    process.env.DATABASE_URL ??
    "postgresql://novel_user:novel_password@localhost:5432/novel_db";

  if (isServerlessRuntime()) {
    const client = neon(url);
    return drizzleNeon(client, { schema });
  }

  cachedPool ??= new Pool({
    connectionString: url,
    max: Number(process.env.DB_POOL_MAX ?? 10),
  });

  return drizzleNode(cachedPool, { schema });
}

export function getDb(): Database {
  cachedDb ??= createDb();
  return cachedDb;
}

export async function checkDbHealth(): Promise<{
  connected: boolean;
  driver: "serverless" | "tcp";
  database: string;
}> {
  const db = getDb();
  const result: unknown = await db.execute(sql`select current_database() as db`);
  const rows =
    result && typeof result === "object" && "rows" in result && Array.isArray(result.rows)
      ? result.rows
      : Array.isArray(result)
        ? result
        : [];
  const firstRow = rows[0] as { db?: string } | undefined;

  return {
    connected: true,
    driver: isServerlessRuntime() ? "serverless" : "tcp",
    database: firstRow?.db ?? "unknown",
  };
}

export { schema };
