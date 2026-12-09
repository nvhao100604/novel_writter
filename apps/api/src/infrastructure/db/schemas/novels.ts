import {
    pgEnum,
    pgTable,
    text,
    timestamp,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const novelStatusEnum = pgEnum("novel_status", [
    "draft",
    "ongoing",
    "completed",
    "hiatus",
]);

export const novels = pgTable("novels", {
    id: uuid("id").defaultRandom().primaryKey(),
    authorId: uuid("author_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    synopsis: text("synopsis"),
    coverUrl: text("cover_url"),
    status: novelStatusEnum("status").default("draft").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});