import { z } from "zod";
import { paginationQuerySchema, slugSchema, uuidSchema } from "./common.js";
import { editorDocumentSchema } from "./editor.js";

export const chapterStatusSchema = z.enum(["draft", "published"]);

export const createChapterInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: slugSchema.optional(),
  volumeId: uuidSchema.nullable().optional(),
  orderIndex: z.number().int().min(0).default(0),
});

export const updateChapterInputSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  slug: slugSchema.optional(),
  volumeId: uuidSchema.nullable().optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export const autoSaveChapterDraftSchema = z.object({
  content: editorDocumentSchema,
  wordCount: z.number().int().min(0).optional(),
});

export const chapterItemSchema = z.object({
  id: uuidSchema,
  novelId: uuidSchema,
  volumeId: uuidSchema.nullable(),
  title: z.string(),
  slug: z.string(),
  orderIndex: z.number().int(),
  wordCount: z.number().int(),
  status: chapterStatusSchema,
  publishedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const chapterDetailSchema = chapterItemSchema.extend({
  content: editorDocumentSchema,
});

export const chapterReaderSchema = z.object({
  id: uuidSchema,
  novelId: uuidSchema,
  volumeId: uuidSchema.nullable(),
  title: z.string(),
  slug: z.string(),
  wordCount: z.number().int(),
  content: editorDocumentSchema,
  publishedAt: z.string().datetime(),
  navigation: z.object({
    prevChapter: z.object({ id: uuidSchema, slug: z.string(), title: z.string() }).nullable(),
    nextChapter: z.object({ id: uuidSchema, slug: z.string(), title: z.string() }).nullable(),
  }),
});

export const chapterListQuerySchema = paginationQuerySchema.extend({
  volumeId: uuidSchema.optional(),
  status: chapterStatusSchema.optional(),
});

export type ChapterStatus = z.infer<typeof chapterStatusSchema>;
export type CreateChapterInput = z.infer<typeof createChapterInputSchema>;
export type UpdateChapterInput = z.infer<typeof updateChapterInputSchema>;
export type AutoSaveChapterDraftInput = z.infer<typeof autoSaveChapterDraftSchema>;
export type ChapterItem = z.infer<typeof chapterItemSchema>;
export type ChapterDetail = z.infer<typeof chapterDetailSchema>;
export type ChapterReader = z.infer<typeof chapterReaderSchema>;
export type ChapterListQuery = z.infer<typeof chapterListQuerySchema>;