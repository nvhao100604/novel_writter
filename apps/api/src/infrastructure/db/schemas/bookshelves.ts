import {
    pgEnum,
    pgTable,
    timestamp,
    uniqueIndex,
    uuid,
} from "drizzle-orm/pg-core";
import { novels } from "./novels.js";
import { users } from "./users.js";

export const bookshelfStatusEnum = pgEnum("bookshelf_status", [
    "reading",
    "plan_to_read",
    "completed",
    "dropped",
]);

export const bookshelves = pgTable(
    "bookshelves",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        userId: uuid("user_id")
            .notNull()
            .references(() => users.id, { onDelete: "cascade" }),
        novelId: uuid("novel_id")
            .notNull()
            .references(() => novels.id, { onDelete: "cascade" }),
        status: bookshelfStatusEnum("status").default("reading").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (table) => [
        uniqueIndex("bookshelves_user_novel_idx").on(table.userId, table.novelId),
    ],
);