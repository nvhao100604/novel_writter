"use client";

import type {
  ChapterDetailResponse,
  ChapterListResponse,
  ChapterReaderResponse,
  ChapterResponse,
  CreateChapterInput,
  DeleteResponse,
  EditorDocument,
  ReorderChaptersInput,
  UpdateChapterInput,
} from "@repo/contracts";
import { useCallback, useEffect, useRef, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import { useAuth } from "@/components/auth/auth-provider";
import { swrKeyMatchers, swrKeys } from "@/lib/swr-keys";
import { chaptersService } from "@/services";

export function usePublicChapters(novelSlug: string | null | undefined) {
  const key = novelSlug ? swrKeys.publicChaptersList(novelSlug) : null;
  return useSWR<ChapterListResponse>(key, () =>
    chaptersService.listPublicChapters(novelSlug!),
  );
}

export function useChapterReader(
  novelSlug: string | null | undefined,
  chapterSlug: string | null | undefined,
) {
  const key =
    novelSlug && chapterSlug
      ? swrKeys.publicChapterReader(novelSlug, chapterSlug)
      : null;

  return useSWR<ChapterReaderResponse>(
    key,
    () => chaptersService.getChapterReader(novelSlug!, chapterSlug!),
    {
      revalidateOnFocus: false,
    },
  );
}

export function useStudioChapters(novelId: string | null | undefined) {
  const { isAuthenticated, status } = useAuth();
  const key =
    isAuthenticated && status !== "loading" && novelId
      ? swrKeys.studioChaptersList(novelId)
      : null;

  return useSWR<ChapterListResponse>(key, () =>
    chaptersService.listStudioChapters(novelId!),
  );
}

export function useStudioChapter(
  novelId: string | null | undefined,
  chapterId: string | null | undefined,
) {
  const { isAuthenticated, status } = useAuth();
  const key =
    isAuthenticated && status !== "loading" && novelId && chapterId
      ? swrKeys.studioChapterDetail(novelId, chapterId)
      : null;

  // Disable focus/reconnect revalidation so switching browser tabs never
  // overwrites active editor drafts.
  return useSWR<ChapterDetailResponse>(
    key,
    () => chaptersService.getStudioChapter(novelId!, chapterId!),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );
}

export function useChapterMutations(novelId: string) {
  const { mutate } = useSWRConfig();

  const createChapter = useCallback(
    async (input: CreateChapterInput): Promise<ChapterDetailResponse> => {
      const result = await chaptersService.createChapter(novelId, input);
      await Promise.all([
        mutate(swrKeys.studioChaptersList(novelId)),
        mutate(
          swrKeys.studioChapterDetail(novelId, result.chapter.id),
          result,
          { revalidate: false },
        ),
      ]);
      return result;
    },
    [mutate, novelId],
  );

  const updateChapter = useCallback(
    async (
      chapterId: string,
      input: UpdateChapterInput,
    ): Promise<ChapterResponse> => {
      const result = await chaptersService.updateChapter(novelId, chapterId, input);
      await Promise.all([
        mutate(swrKeys.studioChaptersList(novelId)),
        mutate(swrKeys.studioChapterDetail(novelId, chapterId)),
      ]);
      return result;
    },
    [mutate, novelId],
  );

  const publishChapter = useCallback(
    async (chapterId: string): Promise<ChapterDetailResponse> => {
      const result = await chaptersService.publishChapter(novelId, chapterId);
      await Promise.all([
        mutate(swrKeys.studioChaptersList(novelId)),
        mutate(swrKeys.studioChapterDetail(novelId, chapterId), result, {
          revalidate: false,
        }),
        mutate(swrKeys.studioNovelDetail(novelId)),
        mutate(swrKeyMatchers.isPublicChapters),
        mutate(swrKeyMatchers.isPublicNovelDetail),
      ]);
      return result;
    },
    [mutate, novelId],
  );

  const unpublishChapter = useCallback(
    async (chapterId: string): Promise<ChapterDetailResponse> => {
      const result = await chaptersService.unpublishChapter(novelId, chapterId);
      await Promise.all([
        mutate(swrKeys.studioChaptersList(novelId)),
        mutate(swrKeys.studioChapterDetail(novelId, chapterId), result, {
          revalidate: false,
        }),
        mutate(swrKeys.studioNovelDetail(novelId)),
        mutate(swrKeyMatchers.isPublicChapters),
        mutate(swrKeyMatchers.isPublicNovelDetail),
      ]);
      return result;
    },
    [mutate, novelId],
  );

  const deleteChapter = useCallback(
    async (chapterId: string): Promise<DeleteResponse> => {
      const result = await chaptersService.deleteChapter(novelId, chapterId);
      await Promise.all([
        mutate(swrKeys.studioChaptersList(novelId)),
        mutate(swrKeys.studioChapterDetail(novelId, chapterId), undefined, {
          revalidate: false,
        }),
        mutate(swrKeys.studioNovelDetail(novelId)),
        mutate(swrKeyMatchers.isPublicChapters),
        mutate(swrKeyMatchers.isPublicNovelDetail),
      ]);
      return result;
    },
    [mutate, novelId],
  );

  const reorderChapters = useCallback(
    async (
      input: ReorderChaptersInput,
    ): Promise<ChapterListResponse | undefined> => {
      const key = swrKeys.studioChaptersList(novelId);
      return mutate<ChapterListResponse>(
        key,
        () => chaptersService.reorderChapters(novelId, input),
        {
          optimisticData: (current) => {
            if (!current) {
              return { items: [] };
            }
            const byId = new Map(current.items.map((ch) => [ch.id, ch]));
            const reordered = input.chapterIds
              .map((id, index) => {
                const ch = byId.get(id);
                return ch ? { ...ch, orderIndex: index } : null;
              })
              .filter((ch): ch is NonNullable<typeof ch> => ch !== null);

            const includedIds = new Set(reordered.map((c) => c.id));
            const remaining = current.items.filter((c) => !includedIds.has(c.id));

            return { items: [...reordered, ...remaining] };
          },
          rollbackOnError: true,
          populateCache: true,
          revalidate: false,
        },
      );
    },
    [mutate, novelId],
  );

  return {
    createChapter,
    updateChapter,
    publishChapter,
    unpublishChapter,
    deleteChapter,
    reorderChapters,
  };
}

export type AutoSaveStatus = "idle" | "saving" | "saved" | "error";

export interface UseChapterAutoSaveOptions {
  debounceMs?: number;
}

export function useChapterAutoSave(
  novelId: string | null | undefined,
  chapterId: string | null | undefined,
  options: UseChapterAutoSaveOptions = {},
) {
  const { debounceMs = 1500 } = options;
  const { mutate } = useSWRConfig();

  const [status, setStatus] = useState<AutoSaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingDraftRef = useRef<EditorDocument | null>(null);
  const requestSeqRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer, novelId, chapterId]);

  const executeSave = useCallback(
    async (draftContent: EditorDocument): Promise<ChapterDetailResponse | null> => {
      if (!novelId || !chapterId) {
        return null;
      }

      const seq = ++requestSeqRef.current;
      pendingDraftRef.current = null;
      setStatus("saving");
      setError(null);

      try {
        const result = await chaptersService.autoSaveChapterDraft(
          novelId,
          chapterId,
          { draftContent },
        );

        // Silently sync chapter detail cache without triggering network revalidation.
        await mutate(swrKeys.studioChapterDetail(novelId, chapterId), result, {
          revalidate: false,
        });

        if (seq === requestSeqRef.current) {
          setStatus("saved");
          setLastSavedAt(new Date());
        }

        return result;
      } catch (err) {
        const normalizedError =
          err instanceof Error ? err : new Error("Failed to auto-save chapter draft");
        console.warn("[chapters] Draft auto-save failed", {
          novelId,
          chapterId,
          reason: normalizedError.message,
        });

        if (seq === requestSeqRef.current) {
          setStatus("error");
          setError(normalizedError);
        }

        return null;
      }
    },
    [novelId, chapterId, mutate],
  );

  const scheduleSave = useCallback(
    (draftContent: EditorDocument) => {
      if (!novelId || !chapterId) return;

      pendingDraftRef.current = draftContent;
      clearTimer();

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const latestDraft = pendingDraftRef.current;
        if (latestDraft) {
          void executeSave(latestDraft);
        }
      }, debounceMs);
    },
    [novelId, chapterId, debounceMs, clearTimer, executeSave],
  );

  const flushSave = useCallback(
    async (draftContent?: EditorDocument): Promise<ChapterDetailResponse | null> => {
      clearTimer();
      const targetDraft = draftContent ?? pendingDraftRef.current;
      if (!targetDraft) {
        return null;
      }
      return executeSave(targetDraft);
    },
    [clearTimer, executeSave],
  );

  return {
    status,
    lastSavedAt,
    error,
    scheduleSave,
    flushSave,
  };
}
