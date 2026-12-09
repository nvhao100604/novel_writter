import {
  createNovelInputSchema,
  deleteResponseSchema,
  novelDetailResponseSchema,
  novelListResponseSchema,
  novelResponseSchema,
  updateNovelInputSchema,
  type CreateNovelInput,
  type DeleteResponse,
  type NovelDetailResponse,
  type NovelListQuery,
  type NovelListResponse,
  type NovelResponse,
  type StudioNovelListQuery,
  type UpdateNovelInput,
} from "@repo/contracts";
import { apiRequest, buildQueryString } from "@/lib/api-client";

export type PublicNovelsQueryParams = Partial<NovelListQuery>;
export type StudioNovelsQueryParams = Partial<StudioNovelListQuery>;

export const novelsService = {
  async listPublicNovels(
    query?: PublicNovelsQueryParams,
  ): Promise<NovelListResponse> {
    const qs = buildQueryString(query);
    return apiRequest(`/api/novels${qs}`, {
      method: "GET",
      responseSchema: novelListResponseSchema,
      retryOnUnauthorized: false,
    });
  },

  async getPublicNovel(slug: string): Promise<NovelDetailResponse> {
    return apiRequest(`/api/novels/${encodeURIComponent(slug)}`, {
      method: "GET",
      responseSchema: novelDetailResponseSchema,
      retryOnUnauthorized: false,
    });
  },

  async listStudioNovels(
    query?: StudioNovelsQueryParams,
  ): Promise<NovelListResponse> {
    const qs = buildQueryString(query);
    return apiRequest(`/api/studio/novels${qs}`, {
      method: "GET",
      responseSchema: novelListResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async getStudioNovel(novelId: string): Promise<NovelDetailResponse> {
    return apiRequest(`/api/studio/novels/${encodeURIComponent(novelId)}`, {
      method: "GET",
      responseSchema: novelDetailResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async createNovel(input: CreateNovelInput): Promise<NovelResponse> {
    const validated = createNovelInputSchema.parse(input);
    return apiRequest("/api/novels", {
      method: "POST",
      body: validated,
      responseSchema: novelResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async updateNovel(
    novelId: string,
    input: UpdateNovelInput,
  ): Promise<NovelResponse> {
    const validated = updateNovelInputSchema.parse(input);
    return apiRequest(`/api/novels/${encodeURIComponent(novelId)}`, {
      method: "PATCH",
      body: validated,
      responseSchema: novelResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async deleteNovel(novelId: string): Promise<DeleteResponse> {
    return apiRequest(`/api/novels/${encodeURIComponent(novelId)}`, {
      method: "DELETE",
      responseSchema: deleteResponseSchema,
      retryOnUnauthorized: true,
    });
  },
};
