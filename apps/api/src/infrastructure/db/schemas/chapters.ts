import type { EditorDocument } from "@repo/contracts";
import {
    integer,
    jsonb,
    pgEnum,
    pgTable,
    timestamp,
    uniqueIndex,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import { novels } from "./novels.js";
import { volumes } from "./volumes.js";

export const chapterStatusEnum = pgEnum("chapter_status", ["draft", "published"]);

export const chapters = pgTable(
    "chapters",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        novelId: uuid("novel_id")
            .notNull()
            .references(() => novels.id, { onDelete: "cascade" }),
        volumeId: uuid("volume_id").references(() => volumes.id, {
            onDelete: "set null",
        }),
        title: varchar("title", { length: 200 }).notNull(),
        slug: varchar("slug", { length: 200 }).notNull(),
        orderIndex: integer("order_index").default(0).notNull(),
        draftContent: jsonb("draft_content")
            .$type<EditorDocument>()
            .default({ type: "doc", content: [] })
            .notNull(),
        publishedContent: jsonb("published_content").$type<EditorDocument>(),
        wordCount: integer("word_count").default(0).notNull(),
        status: chapterStatusEnum("status").default("draft").notNull(),
        publishedAt: timestamp("published_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [uniqueIndex("chapters_novel_slug_idx").on(table.novelId, table.slug)],
);