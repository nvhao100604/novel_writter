import { z } from "zod";
import { paginationQuerySchema, slugSchema, uuidSchema } from "./common.js";
import { editorDocumentSchema } from "./editor.js";

export const chapterStatusSchema = z.enum(["draft", "published"]);

export const createChapterInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: slugSchema.optional(),
  volumeId: uuidSchema.nullable().optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export const updateChapterInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200).optional(),
  slug: slugSchema.optional(),
  volumeId: uuidSchema.nullable().optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export const autoSaveChapterDraftSchema = z.object({
  draftContent: editorDocumentSchema,
});

export const reorderChaptersInputSchema = z.object({
  chapterIds: z.array(uuidSchema).min(1, "Must provide at least one chapter ID"),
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
  draftContent: editorDocumentSchema,
  publishedContent: editorDocumentSchema.nullable(),
});

export const chapterNavItemSchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  title: z.string(),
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
    prevChapter: chapterNavItemSchema.nullable(),
    nextChapter: chapterNavItemSchema.nullable(),
  }),
});

export const chapterListQuerySchema = paginationQuerySchema.extend({
  volumeId: uuidSchema.optional(),
  status: chapterStatusSchema.optional(),
});

export const chapterListResponseSchema = z.object({
  items: z.array(chapterItemSchema),
});

export const chapterResponseSchema = z.object({
  chapter: chapterItemSchema,
});

export const chapterDetailResponseSchema = z.object({
  chapter: chapterDetailSchema,
});

export const chapterReaderResponseSchema = z.object({
  chapter: chapterReaderSchema,
});

export type ChapterStatus = z.infer<typeof chapterStatusSchema>;
export type CreateChapterInput = z.infer<typeof createChapterInputSchema>;
export type UpdateChapterInput = z.infer<typeof updateChapterInputSchema>;
export type AutoSaveChapterDraftInput = z.infer<typeof autoSaveChapterDraftSchema>;
export type ReorderChaptersInput = z.infer<typeof reorderChaptersInputSchema>;
export type ChapterItem = z.infer<typeof chapterItemSchema>;
export type ChapterDetail = z.infer<typeof chapterDetailSchema>;
export type ChapterNavItem = z.infer<typeof chapterNavItemSchema>;
export type ChapterReader = z.infer<typeof chapterReaderSchema>;
export type ChapterListQuery = z.infer<typeof chapterListQuerySchema>;
export type ChapterListResponse = z.infer<typeof chapterListResponseSchema>;
export type ChapterResponse = z.infer<typeof chapterResponseSchema>;
export type ChapterDetailResponse = z.infer<typeof chapterDetailResponseSchema>;
export type ChapterReaderResponse = z.infer<typeof chapterReaderResponseSchema>;
