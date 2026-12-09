"use client";

import type {
  BookshelfListResponse,
  BookshelfResponse,
  DeleteResponse,
  ReadingProgressListResponse,
  ReadingProgressResponse,
  UpdateBookshelfInput,
  UpdateReadingProgressInput,
} from "@repo/contracts";
import { useCallback } from "react";
import useSWR, { useSWRConfig } from "swr";
import { useAuth } from "@/components/auth/auth-provider";
import { swrKeyMatchers, swrKeys } from "@/lib/swr-keys";
import {
  libraryService,
  type BookshelfQueryParams,
  type ReadingProgressQueryParams,
} from "@/services";

export function useBookshelf(query?: BookshelfQueryParams) {
  const { isAuthenticated, status } = useAuth();
  const key =
    isAuthenticated && status !== "loading"
      ? swrKeys.bookshelfList(query)
      : null;

  return useSWR<BookshelfListResponse>(key, () =>
    libraryService.listBookshelf(query),
  );
}

export function useReadingProgressList(query?: ReadingProgressQueryParams) {
  const { isAuthenticated, status } = useAuth();
  const key =
    isAuthenticated && status !== "loading"
      ? swrKeys.readingProgressList(query)
      : null;

  return useSWR<ReadingProgressListResponse>(key, () =>
    libraryService.listReadingProgress(query),
  );
}

export function useNovelProgress(novelId: string | null | undefined) {
  const { isAuthenticated, status } = useAuth();
  const key =
    isAuthenticated && status !== "loading" && novelId
      ? swrKeys.novelReadingProgress(novelId)
      : null;

  return useSWR<ReadingProgressResponse>(key, () =>
    libraryService.getNovelProgress(novelId!),
  );
}

export function useLibraryMutations() {
  const { mutate } = useSWRConfig();

  const upsertBookshelf = useCallback(
    async (
      novelId: string,
      input: UpdateBookshelfInput,
    ): Promise<BookshelfResponse> => {
      // Optimistically update status in any cached bookshelf lists that already contain novelId.
      await mutate<BookshelfListResponse>(
        swrKeyMatchers.isBookshelfList,
        (current) => {
          if (!current) return current;
          const exists = current.items.some((item) => item.novelId === novelId);
          if (!exists) return current;
          return {
            ...current,
            items: current.items.map((item) =>
              item.novelId === novelId
                ? { ...item, status: input.status, updatedAt: new Date().toISOString() }
                : item,
            ),
          };
        },
        { revalidate: false },
      );

      try {
        const result = await libraryService.upsertBookshelf(novelId, input);
        await mutate(swrKeyMatchers.isBookshelfList);
        return result;
      } catch (err) {
        // Revalidate to roll back optimistic status update on failure.
        await mutate(swrKeyMatchers.isBookshelfList);
        throw err;
      }
    },
    [mutate],
  );

  const removeBookshelf = useCallback(
    async (novelId: string): Promise<DeleteResponse> => {
      const result = await libraryService.removeBookshelf(novelId);
      await mutate(swrKeyMatchers.isBookshelfList);
      return result;
    },
    [mutate],
  );

  const upsertReadingProgress = useCallback(
    async (
      novelId: string,
      input: UpdateReadingProgressInput,
    ): Promise<ReadingProgressResponse> => {
      const result = await libraryService.upsertReadingProgress(novelId, input);
      await Promise.all([
        // Populate single-novel progress cache directly without triggering extra GET churn.
        mutate(swrKeys.novelReadingProgress(novelId), result, {
          revalidate: false,
        }),
        mutate(swrKeyMatchers.isReadingProgressList),
      ]);
      return result;
    },
    [mutate],
  );

  const deleteReadingProgress = useCallback(
    async (novelId: string): Promise<DeleteResponse> => {
      const result = await libraryService.deleteReadingProgress(novelId);
      await Promise.all([
        mutate<ReadingProgressResponse>(
          swrKeys.novelReadingProgress(novelId),
          { progress: null },
          { revalidate: false },
        ),
        mutate(swrKeyMatchers.isReadingProgressList),
      ]);
      return result;
    },
    [mutate],
  );

  return {
    upsertBookshelf,
    removeBookshelf,
    upsertReadingProgress,
    deleteReadingProgress,
  };
}
