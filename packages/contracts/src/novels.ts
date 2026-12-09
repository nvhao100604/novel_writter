import { z } from "zod";
import {
  paginationMetaSchema,
  paginationQuerySchema,
  slugSchema,
  uuidSchema,
} from "./common.js";

export const novelStatusSchema = z.enum(["draft", "ongoing", "completed", "hiatus"]);

export const createNovelInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: slugSchema.optional(),
  synopsis: z.string().trim().max(5000).nullable().optional(),
  coverUrl: z.string().url("Invalid cover URL").max(2048).nullable().optional(),
  status: novelStatusSchema.default("draft"),
});

export const updateNovelInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200).optional(),
  slug: slugSchema.optional(),
  synopsis: z.string().trim().max(5000).nullable().optional(),
  coverUrl: z.string().url("Invalid cover URL").max(2048).nullable().optional(),
  status: novelStatusSchema.optional(),
});

export const novelItemSchema = z.object({
  id: uuidSchema,
  authorId: uuidSchema,
  title: z.string(),
  slug: z.string(),
  synopsis: z.string().nullable(),
  coverUrl: z.string().nullable(),
  status: novelStatusSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const novelAuthorSnippetSchema = z.object({
  id: uuidSchema,
  username: z.string(),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});

export const novelDetailSchema = novelItemSchema.extend({
  author: novelAuthorSnippetSchema,
  totalChapters: z.number().int().default(0),
  totalWords: z.number().int().default(0),
});

export const novelListQuerySchema = paginationQuerySchema.extend({
  status: novelStatusSchema.optional(),
  authorId: uuidSchema.optional(),
  search: z.string().trim().optional(),
});

export const studioNovelListQuerySchema = paginationQuerySchema.extend({
  status: novelStatusSchema.optional(),
  search: z.string().trim().optional(),
});

export const novelListResponseSchema = z.object({
  items: z.array(novelItemSchema),
  pagination: paginationMetaSchema,
});

export const novelResponseSchema = z.object({
  novel: novelItemSchema,
});

export const novelDetailResponseSchema = z.object({
  novel: novelDetailSchema,
});

export type NovelStatus = z.infer<typeof novelStatusSchema>;
export type CreateNovelInput = z.infer<typeof createNovelInputSchema>;
export type UpdateNovelInput = z.infer<typeof updateNovelInputSchema>;
export type NovelItem = z.infer<typeof novelItemSchema>;
export type NovelAuthorSnippet = z.infer<typeof novelAuthorSnippetSchema>;
export type NovelDetail = z.infer<typeof novelDetailSchema>;
export type NovelListQuery = z.infer<typeof novelListQuerySchema>;
export type StudioNovelListQuery = z.infer<typeof studioNovelListQuerySchema>;
export type NovelListResponse = z.infer<typeof novelListResponseSchema>;
export type NovelResponse = z.infer<typeof novelResponseSchema>;
export type NovelDetailResponse = z.infer<typeof novelDetailResponseSchema>;