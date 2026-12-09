import {
    integer,
    pgTable,
    timestamp,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import { novels } from "./novels.js";

export const volumes = pgTable("volumes", {
    id: uuid("id").defaultRandom().primaryKey(),
    novelId: uuid("novel_id")
        .notNull()
        .references(() => novels.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    orderIndex: integer("order_index").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});