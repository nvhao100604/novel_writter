"use client";

import type { ChapterDetail, ChapterDetailResponse, EditorDocument } from "@repo/contracts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSWRConfig } from "swr";
import {
  areEditorDocumentsEqual,
  clearLocalChapterDraft,
  countEditorWords,
  DEFAULT_WORDS_PER_PAGE,
  EMPTY_EDITOR_DOCUMENT,
  getPageProgress,
  readLocalChapterDraft,
  writeLocalChapterDraft,
  type LocalChapterDraft,
  type PageProgress,
} from "@/lib/editor-utils";
import { swrKeys } from "@/lib/swr-keys";
import { chaptersService } from "@/services";
import { useChapterMutations, useStudioChapter } from "./use-chapters";

export type EditorSaveStatus = "idle" | "saving" | "saved" | "error";
export type EditorPublishStatus = "idle" | "publishing" | "unpublishing" | "error";

export interface UseChapterEditorControllerOptions {
  novelId: string | null | undefined;
  chapterId: string | null | undefined;
  enableKeyboardShortcut?: boolean;
  localBackupDebounceMs?: number;
  wordsPerPage?: number;
}

export interface UseChapterEditorControllerResult {
  chapter: ChapterDetail | null;
  isLoading: boolean;
  loadError: Error | null;
  title: string;
  draftContent: EditorDocument;
  setTitle: (nextTitle: string) => void;
  setDraftContent: (nextDoc: EditorDocument) => void;
  isDirty: boolean;
  isPublished: boolean;
  hasUnpublishedChanges: boolean;
  liveWordCount: number;
  estimatedPages: number;
  wordsPerPage: number;
  pageProgress: PageProgress;
  saveStatus: EditorSaveStatus;
  publishStatus: EditorPublishStatus;
  lastSavedAt: Date | null;
  error: Error | null;
  hasLocalRecovery: boolean;
  localRecoverySavedAt: string | null;
  restoreLocalDraft: () => void;
  discardLocalDraft: () => void;
  saveDraft: () => Promise<boolean>;
  publish: () => Promise<boolean>;
  unpublish: () => Promise<boolean>;
}

export function useChapterEditorController({
  novelId,
  chapterId,
  enableKeyboardShortcut = true,
  localBackupDebounceMs = 3000,
  wordsPerPage = DEFAULT_WORDS_PER_PAGE,
}: UseChapterEditorControllerOptions): UseChapterEditorControllerResult {
  const { mutate } = useSWRConfig();
  const {
    data,
    error: swrError,
    isLoading,
  } = useStudioChapter(novelId, chapterId);
  const { publishChapter, unpublishChapter } = useChapterMutations(novelId ?? "");

  const chapter = data?.chapter ?? null;

  const [title, setTitleState] = useState("");
  const [draftContent, setDraftContentState] = useState<EditorDocument>(
    EMPTY_EDITOR_DOCUMENT,
  );
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<EditorSaveStatus>("idle");
  const [publishStatus, setPublishStatus] = useState<EditorPublishStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const [recoveryCandidate, setRecoveryCandidate] = useState<LocalChapterDraft | null>(
    null,
  );

  // Refs for fresh state inside debounced timers, keyboard handlers, and async flows.
  const hydratedChapterIdRef = useRef<string | null>(null);
  const serverTitleRef = useRef<string>("");
  const serverDraftRef = useRef<EditorDocument>(EMPTY_EDITOR_DOCUMENT);
  const titleRef = useRef<string>("");
  const draftContentRef = useRef<EditorDocument>(EMPTY_EDITOR_DOCUMENT);
  const isDirtyRef = useRef<boolean>(false);
  const inFlightSaveRef = useRef<Promise<boolean> | null>(null);
  const localBackupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLocalBackupTimer = useCallback(() => {
    if (localBackupTimerRef.current !== null) {
      clearTimeout(localBackupTimerRef.current);
      localBackupTimerRef.current = null;
    }
  }, []);

  const scheduleLocalBackup = useCallback(
    (nextTitle: string, nextDoc: EditorDocument) => {
      if (!chapterId) return;
      clearLocalBackupTimer();

      localBackupTimerRef.current = setTimeout(() => {
        localBackupTimerRef.current = null;
        writeLocalChapterDraft(chapterId, {
          title: nextTitle,
          draftContent: nextDoc,
          savedAt: new Date().toISOString(),
        });
      }, localBackupDebounceMs);
    },
    [chapterId, clearLocalBackupTimer, localBackupDebounceMs],
  );

  // Reset local editor state whenever chapterId changes.
  useEffect(() => {
    clearLocalBackupTimer();
    hydratedChapterIdRef.current = null;
    serverTitleRef.current = "";
    serverDraftRef.current = EMPTY_EDITOR_DOCUMENT;
    titleRef.current = "";
    draftContentRef.current = EMPTY_EDITOR_DOCUMENT;
    isDirtyRef.current = false;

    setTitleState("");
    setDraftContentState(EMPTY_EDITOR_DOCUMENT);
    setIsDirty(false);
    setSaveStatus("idle");
    setPublishStatus("idle");
    setLastSavedAt(null);
    setError(null);
    setRecoveryCandidate(null);
  }, [chapterId, clearLocalBackupTimer]);

  // Clear pending local backup timer on unmount.
  useEffect(() => {
    return () => {
      clearLocalBackupTimer();
    };
  }, [clearLocalBackupTimer]);

  // Hydrate editor once per chapterId when server data loads (never overwrite dirty edits).
  useEffect(() => {
    if (!chapter || !chapterId || chapter.id !== chapterId) {
      return;
    }

    if (hydratedChapterIdRef.current === chapterId) {
      return;
    }

    hydratedChapterIdRef.current = chapterId;
    serverTitleRef.current = chapter.title;
    serverDraftRef.current = chapter.draftContent;
    titleRef.current = chapter.title;
    draftContentRef.current = chapter.draftContent;
    isDirtyRef.current = false;

    setTitleState(chapter.title);
    setDraftContentState(chapter.draftContent);
    setIsDirty(false);
    setLastSavedAt(new Date(chapter.updatedAt));

    const localBackup = readLocalChapterDraft(chapterId);
    if (localBackup) {
      const localTime = Date.parse(localBackup.savedAt);
      const serverTime = Date.parse(chapter.updatedAt);
      const isNewerThanServer =
        Number.isFinite(localTime) &&
        Number.isFinite(serverTime) &&
        localTime > serverTime;
      const differsFromServer =
        localBackup.title !== chapter.title ||
        !areEditorDocumentsEqual(localBackup.draftContent, chapter.draftContent);

      if (isNewerThanServer && differsFromServer) {
        setRecoveryCandidate(localBackup);
      } else {
        clearLocalChapterDraft(chapterId);
        setRecoveryCandidate(null);
      }
    }
  }, [chapter, chapterId]);

  const setTitle = useCallback(
    (nextTitle: string) => {
      titleRef.current = nextTitle;
      setTitleState(nextTitle);

      const dirty =
        nextTitle !== serverTitleRef.current ||
        !areEditorDocumentsEqual(draftContentRef.current, serverDraftRef.current);
      isDirtyRef.current = dirty;
      setIsDirty(dirty);

      if (dirty) {
        setSaveStatus((prev) => (prev === "saved" || prev === "error" ? "idle" : prev));
        scheduleLocalBackup(nextTitle, draftContentRef.current);
      }
    },
    [scheduleLocalBackup],
  );

  const setDraftContent = useCallback(
    (nextDoc: EditorDocument) => {
      draftContentRef.current = nextDoc;
      setDraftContentState(nextDoc);

      const dirty =
        titleRef.current !== serverTitleRef.current ||
        !areEditorDocumentsEqual(nextDoc, serverDraftRef.current);
      isDirtyRef.current = dirty;
      setIsDirty(dirty);

      if (dirty) {
        setSaveStatus((prev) => (prev === "saved" || prev === "error" ? "idle" : prev));
        scheduleLocalBackup(titleRef.current, nextDoc);
      }
    },
    [scheduleLocalBackup],
  );

  const restoreLocalDraft = useCallback(() => {
    if (!recoveryCandidate) return;

    const restoredTitle = recoveryCandidate.title;
    const restoredDoc = recoveryCandidate.draftContent;

    titleRef.current = restoredTitle;
    draftContentRef.current = restoredDoc;
    isDirtyRef.current = true;

    setTitleState(restoredTitle);
    setDraftContentState(restoredDoc);
    setIsDirty(true);
    setSaveStatus("idle");
    setRecoveryCandidate(null);
  }, [recoveryCandidate]);

  const discardLocalDraft = useCallback(() => {
    if (chapterId) {
      clearLocalChapterDraft(chapterId);
    }
    setRecoveryCandidate(null);
  }, [chapterId]);

  const saveDraft = useCallback(async (): Promise<boolean> => {
    if (!novelId || !chapterId) {
      return false;
    }

    if (inFlightSaveRef.current) {
      return inFlightSaveRef.current;
    }

    if (!isDirtyRef.current) {
      return true;
    }

    clearLocalBackupTimer();

    const targetTitle = titleRef.current;
    const targetDraft = draftContentRef.current;
    const trimmedTitle = targetTitle.trim();
    const titleChanged =
      trimmedTitle.length > 0 && trimmedTitle !== serverTitleRef.current;

    const runSave = (async (): Promise<boolean> => {
      setSaveStatus("saving");
      setError(null);

      try {
        const draftResponse = await chaptersService.autoSaveChapterDraft(
          novelId,
          chapterId,
          { draftContent: targetDraft },
        );

        let mergedResponse: ChapterDetailResponse = draftResponse;

        if (titleChanged) {
          const metaResponse = await chaptersService.updateChapter(
            novelId,
            chapterId,
            { title: trimmedTitle },
          );
          mergedResponse = {
            chapter: {
              ...draftResponse.chapter,
              title: metaResponse.chapter.title,
              slug: metaResponse.chapter.slug,
              updatedAt: metaResponse.chapter.updatedAt,
            },
          };
        }

        serverTitleRef.current = mergedResponse.chapter.title;
        serverDraftRef.current = mergedResponse.chapter.draftContent;

        await mutate(
          swrKeys.studioChapterDetail(novelId, chapterId),
          mergedResponse,
          { revalidate: false },
        );

        if (titleChanged) {
          await mutate(swrKeys.studioChaptersList(novelId));
        }

        clearLocalChapterDraft(chapterId);
        setRecoveryCandidate(null);

        // Re-check dirty state in case the author typed while the save was in flight.
        const stillDirty =
          titleRef.current !== serverTitleRef.current ||
          !areEditorDocumentsEqual(draftContentRef.current, serverDraftRef.current);

        isDirtyRef.current = stillDirty;
        setIsDirty(stillDirty);
        setLastSavedAt(new Date(mergedResponse.chapter.updatedAt));
        setSaveStatus(stillDirty ? "idle" : "saved");

        console.info("[editor] Chapter draft saved", {
          novelId,
          chapterId,
          wordCount: mergedResponse.chapter.wordCount,
        });

        return true;
      } catch (err) {
        const normalizedError =
          err instanceof Error ? err : new Error("Failed to save chapter draft");

        console.warn("[editor] Chapter draft save failed", {
          novelId,
          chapterId,
          reason: normalizedError.message,
        });

        setSaveStatus("error");
        setError(normalizedError);
        return false;
      } finally {
        inFlightSaveRef.current = null;
      }
    })();

    inFlightSaveRef.current = runSave;
    return runSave;
  }, [novelId, chapterId, clearLocalBackupTimer, mutate]);

  const publish = useCallback(async (): Promise<boolean> => {
    if (!novelId || !chapterId) {
      return false;
    }

    setError(null);

    // Ensure local edits are persisted to the server before publishing.
    if (isDirtyRef.current) {
      const saved = await saveDraft();
      if (!saved) {
        setPublishStatus("error");
        return false;
      }
    }

    setPublishStatus("publishing");
    try {
      const result = await publishChapter(chapterId);
      serverDraftRef.current = result.chapter.draftContent;
      clearLocalChapterDraft(chapterId);
      setRecoveryCandidate(null);
      setLastSavedAt(new Date(result.chapter.updatedAt));
      setPublishStatus("idle");

      console.info("[editor] Chapter published", {
        novelId,
        chapterId,
        wordCount: result.chapter.wordCount,
      });

      return true;
    } catch (err) {
      const normalizedError =
        err instanceof Error ? err : new Error("Failed to publish chapter");

      console.warn("[editor] Chapter publish failed", {
        novelId,
        chapterId,
        reason: normalizedError.message,
      });

      setPublishStatus("error");
      setError(normalizedError);
      return false;
    }
  }, [novelId, chapterId, saveDraft, publishChapter]);

  const unpublish = useCallback(async (): Promise<boolean> => {
    if (!novelId || !chapterId) {
      return false;
    }

    setError(null);
    setPublishStatus("unpublishing");

    try {
      const result = await unpublishChapter(chapterId);
      setLastSavedAt(new Date(result.chapter.updatedAt));
      setPublishStatus("idle");

      console.info("[editor] Chapter unpublished", {
        novelId,
        chapterId,
      });

      return true;
    } catch (err) {
      const normalizedError =
        err instanceof Error ? err : new Error("Failed to unpublish chapter");

      console.warn("[editor] Chapter unpublish failed", {
        novelId,
        chapterId,
        reason: normalizedError.message,
      });

      setPublishStatus("error");
      setError(normalizedError);
      return false;
    }
  }, [novelId, chapterId, unpublishChapter]);

  // Warn before closing or reloading the tab when unsaved changes exist.
  useEffect(() => {
    if (!isDirty) return;

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty]);

  // Bind Ctrl+S / Cmd+S to manual saveDraft().
  useEffect(() => {
    if (!enableKeyboardShortcut) return;

    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveDraft();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enableKeyboardShortcut, saveDraft]);

  const liveWordCount = useMemo(
    () => countEditorWords(draftContent),
    [draftContent],
  );

  const normalizedWordsPerPage = useMemo(() => {
    if (!Number.isFinite(wordsPerPage) || wordsPerPage <= 0) {
      return DEFAULT_WORDS_PER_PAGE;
    }
    return Math.max(1, Math.floor(wordsPerPage));
  }, [wordsPerPage]);

  const pageProgress = useMemo(
    () => getPageProgress(liveWordCount, normalizedWordsPerPage),
    [liveWordCount, normalizedWordsPerPage],
  );

  const isPublished = chapter?.status === "published";

  const hasUnpublishedChanges = useMemo(() => {
    if (!isPublished || !chapter) return false;
    return !areEditorDocumentsEqual(draftContent, chapter.publishedContent);
  }, [isPublished, chapter, draftContent]);

  const loadError =
    swrError instanceof Error
      ? swrError
      : swrError
        ? new Error("Failed to load chapter")
        : null;

  return {
    chapter,
    isLoading,
    loadError,
    title,
    draftContent,
    setTitle,
    setDraftContent,
    isDirty,
    isPublished,
    hasUnpublishedChanges,
    liveWordCount,
    estimatedPages: pageProgress.estimatedPages,
    wordsPerPage: normalizedWordsPerPage,
    pageProgress,
    saveStatus,
    publishStatus,
    lastSavedAt,
    error,
    hasLocalRecovery: recoveryCandidate !== null,
    localRecoverySavedAt: recoveryCandidate?.savedAt ?? null,
    restoreLocalDraft,
    discardLocalDraft,
    saveDraft,
    publish,
    unpublish,
  };
}
