import {
  bookshelfListResponseSchema,
  bookshelfResponseSchema,
  deleteResponseSchema,
  readingProgressListResponseSchema,
  readingProgressResponseSchema,
  updateBookshelfInputSchema,
  updateReadingProgressInputSchema,
  type BookshelfListResponse,
  type BookshelfQuery,
  type BookshelfResponse,
  type DeleteResponse,
  type PaginationQuery,
  type ReadingProgressListResponse,
  type ReadingProgressResponse,
  type UpdateBookshelfInput,
  type UpdateReadingProgressInput,
} from "@repo/contracts";
import { apiRequest, buildQueryString } from "@/lib/api-client";

export type BookshelfQueryParams = Partial<BookshelfQuery>;
export type ReadingProgressQueryParams = Partial<PaginationQuery>;

export const libraryService = {
  async listBookshelf(
    query?: BookshelfQueryParams,
  ): Promise<BookshelfListResponse> {
    const qs = buildQueryString(query);
    return apiRequest(`/api/library/bookshelf${qs}`, {
      method: "GET",
      responseSchema: bookshelfListResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async upsertBookshelf(
    novelId: string,
    input: UpdateBookshelfInput,
  ): Promise<BookshelfResponse> {
    const validated = updateBookshelfInputSchema.parse(input);
    return apiRequest(`/api/library/bookshelf/${encodeURIComponent(novelId)}`, {
      method: "PUT",
      body: validated,
      responseSchema: bookshelfResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async removeBookshelf(novelId: string): Promise<DeleteResponse> {
    return apiRequest(`/api/library/bookshelf/${encodeURIComponent(novelId)}`, {
      method: "DELETE",
      responseSchema: deleteResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async listReadingProgress(
    query?: ReadingProgressQueryParams,
  ): Promise<ReadingProgressListResponse> {
    const qs = buildQueryString(query);
    return apiRequest(`/api/library/progress${qs}`, {
      method: "GET",
      responseSchema: readingProgressListResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async getNovelProgress(novelId: string): Promise<ReadingProgressResponse> {
    return apiRequest(`/api/library/progress/${encodeURIComponent(novelId)}`, {
      method: "GET",
      responseSchema: readingProgressResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async upsertReadingProgress(
    novelId: string,
    input: UpdateReadingProgressInput,
  ): Promise<ReadingProgressResponse> {
    const validated = updateReadingProgressInputSchema.parse(input);
    return apiRequest(`/api/library/progress/${encodeURIComponent(novelId)}`, {
      method: "PUT",
      body: validated,
      responseSchema: readingProgressResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async deleteReadingProgress(novelId: string): Promise<DeleteResponse> {
    return apiRequest(`/api/library/progress/${encodeURIComponent(novelId)}`, {
      method: "DELETE",
      responseSchema: deleteResponseSchema,
      retryOnUnauthorized: true,
    });
  },
};
