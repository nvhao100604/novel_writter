import { z } from "zod";
import {
  paginationMetaSchema,
  paginationQuerySchema,
  uuidSchema,
} from "./common.js";
import { novelItemSchema, novelStatusSchema } from "./novels.js";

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

export const readingProgressNovelSnippetSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  slug: z.string(),
  coverUrl: z.string().nullable(),
  status: novelStatusSchema,
});

export const readingProgressChapterSnippetSchema = z.object({
  id: uuidSchema,
  title: z.string(),
  slug: z.string(),
  orderIndex: z.number().int(),
});

export const readingProgressItemSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  novelId: uuidSchema,
  chapterId: uuidSchema,
  scrollOffset: z.number(),
  updatedAt: z.string().datetime(),
  novel: readingProgressNovelSnippetSchema.optional(),
  chapter: readingProgressChapterSnippetSchema.optional(),
});

export const bookshelfQuerySchema = paginationQuerySchema.extend({
  status: bookshelfStatusSchema.optional(),
});

export const bookshelfListResponseSchema = z.object({
  items: z.array(bookshelfItemSchema),
  pagination: paginationMetaSchema,
});

export const bookshelfResponseSchema = z.object({
  item: bookshelfItemSchema,
});

export const readingProgressListResponseSchema = z.object({
  items: z.array(readingProgressItemSchema),
  pagination: paginationMetaSchema,
});

export const readingProgressResponseSchema = z.object({
  progress: readingProgressItemSchema.nullable(),
});

export type BookshelfStatus = z.infer<typeof bookshelfStatusSchema>;
export type UpdateBookshelfInput = z.infer<typeof updateBookshelfInputSchema>;
export type BookshelfItem = z.infer<typeof bookshelfItemSchema>;
export type UpdateReadingProgressInput = z.infer<typeof updateReadingProgressInputSchema>;
export type ReadingProgressNovelSnippet = z.infer<typeof readingProgressNovelSnippetSchema>;
export type ReadingProgressChapterSnippet = z.infer<typeof readingProgressChapterSnippetSchema>;
export type ReadingProgressItem = z.infer<typeof readingProgressItemSchema>;
export type BookshelfQuery = z.infer<typeof bookshelfQuerySchema>;
export type BookshelfListResponse = z.infer<typeof bookshelfListResponseSchema>;
export type BookshelfResponse = z.infer<typeof bookshelfResponseSchema>;
export type ReadingProgressListResponse = z.infer<typeof readingProgressListResponseSchema>;
export type ReadingProgressResponse = z.infer<typeof readingProgressResponseSchema>;
