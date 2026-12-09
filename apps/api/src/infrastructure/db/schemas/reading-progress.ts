import {
    pgTable,
    real,
    timestamp,
    uniqueIndex,
    uuid,
} from "drizzle-orm/pg-core";
import { chapters } from "./chapters.js";
import { novels } from "./novels.js";
import { users } from "./users.js";

export const readingProgress = pgTable(
    "reading_progress",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        novelId: uuid("novel_id")
            .notNull()
            .references(() => novels.id, { onDelete: "cascade" }),
        chapterId: uuid("chapter_id")
            .notNull()
            .references(() => chapters.id, { onDelete: "cascade" }),
        scrollOffset: real("scroll_offset").default(0).notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [
        uniqueIndex("reading_progress_user_novel_idx").on(
            table.userId,
            table.novelId,
        ),
    ],
);