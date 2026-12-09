import {
  autoSaveChapterDraftSchema,
  chapterDetailResponseSchema,
  chapterListResponseSchema,
  chapterReaderResponseSchema,
  chapterResponseSchema,
  createChapterInputSchema,
  deleteResponseSchema,
  reorderChaptersInputSchema,
  updateChapterInputSchema,
  type AutoSaveChapterDraftInput,
  type ChapterDetailResponse,
  type ChapterListResponse,
  type ChapterReaderResponse,
  type ChapterResponse,
  type CreateChapterInput,
  type DeleteResponse,
  type ReorderChaptersInput,
  type UpdateChapterInput,
} from "@repo/contracts";
import { apiRequest } from "@/lib/api-client";

export const chaptersService = {
  async listPublicChapters(novelSlug: string): Promise<ChapterListResponse> {
    return apiRequest(
      `/api/novels/${encodeURIComponent(novelSlug)}/chapters`,
      {
        method: "GET",
        responseSchema: chapterListResponseSchema,
        retryOnUnauthorized: false,
      },
    );
  },

  async getChapterReader(
    novelSlug: string,
    chapterSlug: string,
  ): Promise<ChapterReaderResponse> {
    return apiRequest(
      `/api/novels/${encodeURIComponent(novelSlug)}/chapters/${encodeURIComponent(chapterSlug)}`,
      {
        method: "GET",
        responseSchema: chapterReaderResponseSchema,
        retryOnUnauthorized: false,
      },
    );
  },

  async listStudioChapters(novelId: string): Promise<ChapterListResponse> {
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters`,
      {
        method: "GET",
        responseSchema: chapterListResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async getStudioChapter(
    novelId: string,
    chapterId: string,
  ): Promise<ChapterDetailResponse> {
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters/${encodeURIComponent(chapterId)}`,
      {
        method: "GET",
        responseSchema: chapterDetailResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async createChapter(
    novelId: string,
    input: CreateChapterInput,
  ): Promise<ChapterDetailResponse> {
    const validated = createChapterInputSchema.parse(input);
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters`,
      {
        method: "POST",
        body: validated,
        responseSchema: chapterDetailResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async updateChapter(
    novelId: string,
    chapterId: string,
    input: UpdateChapterInput,
  ): Promise<ChapterResponse> {
    const validated = updateChapterInputSchema.parse(input);
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters/${encodeURIComponent(chapterId)}`,
      {
        method: "PATCH",
        body: validated,
        responseSchema: chapterResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async autoSaveChapterDraft(
    novelId: string,
    chapterId: string,
    input: AutoSaveChapterDraftInput,
  ): Promise<ChapterDetailResponse> {
    const validated = autoSaveChapterDraftSchema.parse(input);
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters/${encodeURIComponent(chapterId)}/draft`,
      {
        method: "PUT",
        body: validated,
        responseSchema: chapterDetailResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async publishChapter(
    novelId: string,
    chapterId: string,
  ): Promise<ChapterDetailResponse> {
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters/${encodeURIComponent(chapterId)}/publish`,
      {
        method: "POST",
        responseSchema: chapterDetailResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async unpublishChapter(
    novelId: string,
    chapterId: string,
  ): Promise<ChapterDetailResponse> {
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters/${encodeURIComponent(chapterId)}/unpublish`,
      {
        method: "POST",
        responseSchema: chapterDetailResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async reorderChapters(
    novelId: string,
    input: ReorderChaptersInput,
  ): Promise<ChapterListResponse> {
    const validated = reorderChaptersInputSchema.parse(input);
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters/reorder`,
      {
        method: "PUT",
        body: validated,
        responseSchema: chapterListResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async deleteChapter(
    novelId: string,
    chapterId: string,
  ): Promise<DeleteResponse> {
    return apiRequest(
      `/api/studio/novels/${encodeURIComponent(novelId)}/chapters/${encodeURIComponent(chapterId)}`,
      {
        method: "DELETE",
        responseSchema: deleteResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },
};
