import { z } from "zod";
import { paginationQuerySchema, uuidSchema } from "./common.js";
import { novelItemSchema } from "./novels.js";

export const bookshelfStatusSchema = z.enum([
  "reading",
  "plan_to_read",
  "completed",
  "dropped",
]);

export const updateBookshelfInputSchema = z.object({
  status: bookshelfStatusSchema,
});

export const bookshelfItemSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  novelId: uuidSchema,
  status: bookshelfStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  novel: novelItemSchema.optional(),
});

export const updateReadingProgressInputSchema = z.object({
  chapterId: uuidSchema,
  scrollOffset: z.number().min(0).default(0),
});

export const readingProgressItemSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  novelId: uuidSchema,
  chapterId: uuidSchema,
  scrollOffset: z.number(),
  updatedAt: z.string().datetime(),
});

export const bookshelfQuerySchema = paginationQuerySchema.extend({
  status: bookshelfStatusSchema.optional(),
});

export type BookshelfStatus = z.infer<typeof bookshelfStatusSchema>;
export type UpdateBookshelfInput = z.infer<typeof updateBookshelfInputSchema>;
export type BookshelfItem = z.infer<typeof bookshelfItemSchema>;
export type UpdateReadingProgressInput = z.infer<typeof updateReadingProgressInputSchema>;
export type ReadingProgressItem = z.infer<typeof readingProgressItemSchema>;
export type BookshelfQuery = z.infer<typeof bookshelfQuerySchema>;