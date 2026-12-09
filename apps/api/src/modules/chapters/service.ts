import type {
  AutoSaveChapterDraftInput,
  ChapterDetail,
  ChapterItem,
  ChapterReader,
  CreateChapterInput,
  ReorderChaptersInput,
  UpdateChapterInput,
} from "@repo/contracts";
import {
  badRequestError,
  conflictError,
  forbiddenError,
  notFoundError,
} from "../../infrastructure/http/errors.js";
import { appLogger } from "../../infrastructure/logger.js";
import { countEditorWords } from "../../infrastructure/utils/editor.js";
import {
  appendRandomSlugSuffix,
  slugify,
} from "../../infrastructure/utils/slug.js";
import { findNovelOwnershipById } from "../novels/repository.js";
import { findVolumeRecordById } from "../volumes/repository.js";
import {
  createChapterRecord,
  deleteChapterRecord,
  findChapterBySlugInNovel,
  findChapterDetailRecord,
  findChapterSummaryRecord,
  findNovelForPublicChaptersBySlug,
  findPublishedChapterReaderRecord,
  getNextChapterOrderIndex,
  listPublishedChapterNavRecords,
  listPublishedChapterRecords,
  listStudioChapterRecords,
  publishChapterRecord,
  reorderChapterRecords,
  saveChapterDraftRecord,
  unpublishChapterRecord,
  updateChapterMetaRecord,
  type ChapterDetailRecord,
  type ChapterSummaryRecord,
} from "./repository.js";

const MAX_SLUG_ATTEMPTS = 6;

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { code?: unknown; cause?: { code?: unknown } };
  return candidate.code === "23505" || candidate.cause?.code === "23505";
}

function toChapterItem(record: ChapterSummaryRecord): ChapterItem {
  return {
    id: record.id,
    novelId: record.novelId,
    volumeId: record.volumeId,
    title: record.title,
    slug: record.slug,
    orderIndex: record.orderIndex,
    wordCount: record.wordCount,
    status: record.status,
    publishedAt: record.publishedAt ? record.publishedAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function toChapterDetail(record: ChapterDetailRecord): ChapterDetail {
  return {
    ...toChapterItem(record),
    draftContent: record.draftContent,
    publishedContent: record.publishedContent,
  };
}

async function assertNovelOwnership(
  novelId: string,
  userId: string,
  action: string,
): Promise<void> {
  const novel = await findNovelOwnershipById(novelId);
  if (!novel) {
    throw notFoundError("Novel not found");
  }

  if (novel.authorId !== userId) {
    appLogger.warn("Chapter access denied: non-owner", {
      module: "chapters",
      action,
      userId,
      novelId,
    });
    throw forbiddenError("You do not have permission to access chapters for this novel");
  }
}

async function assertVolumeBelongsToNovel(
  volumeId: string,
  novelId: string,
): Promise<void> {
  const volume = await findVolumeRecordById(volumeId);
  if (!volume || volume.novelId !== novelId) {
    throw badRequestError("Volume does not belong to this novel", {
      volumeId,
    });
  }
}

export async function listPublicChapters(novelSlug: string): Promise<ChapterItem[]> {
  const novel = await findNovelForPublicChaptersBySlug(novelSlug);
  if (!novel || novel.status === "draft") {
    throw notFoundError("Novel not found");
  }

  const records = await listPublishedChapterRecords(novel.id);
  return records.map(toChapterItem);
}

export async function getPublicChapterReader(
  novelSlug: string,
  chapterSlug: string,
): Promise<ChapterReader> {
  const novel = await findNovelForPublicChaptersBySlug(novelSlug);
  if (!novel || novel.status === "draft") {
    throw notFoundError("Novel not found");
  }

  const chapter = await findPublishedChapterReaderRecord(novel.id, chapterSlug);
  if (!chapter || !chapter.publishedContent || !chapter.publishedAt) {
    throw notFoundError("Chapter not found");
  }

  const orderedPublished = await listPublishedChapterNavRecords(novel.id);
  const currentIndex = orderedPublished.findIndex((item) => item.id === chapter.id);

  const prevChapter =
    currentIndex > 0 ? (orderedPublished[currentIndex - 1] ?? null) : null;
  const nextChapter =
    currentIndex >= 0 && currentIndex < orderedPublished.length - 1
      ? (orderedPublished[currentIndex + 1] ?? null)
      : null;

  return {
    id: chapter.id,
    novelId: chapter.novelId,
    volumeId: chapter.volumeId,
    title: chapter.title,
    slug: chapter.slug,
    wordCount: chapter.wordCount,
    content: chapter.publishedContent,
    publishedAt: chapter.publishedAt.toISOString(),
    navigation: {
      prevChapter,
      nextChapter,
    },
  };
}

export async function listStudioChapters(
  novelId: string,
  userId: string,
): Promise<ChapterItem[]> {
  await assertNovelOwnership(novelId, userId, "listStudioChapters");
  const records = await listStudioChapterRecords(novelId);
  return records.map(toChapterItem);
}

export async function getStudioChapter(
  novelId: string,
  chapterId: string,
  userId: string,
): Promise<ChapterDetail> {
  await assertNovelOwnership(novelId, userId, "getStudioChapter");

  const chapter = await findChapterDetailRecord(chapterId, novelId);
  if (!chapter) {
    throw notFoundError("Chapter not found");
  }

  return toChapterDetail(chapter);
}

export async function createChapter(
  novelId: string,
  userId: string,
  input: CreateChapterInput,
): Promise<ChapterDetail> {
  await assertNovelOwnership(novelId, userId, "create");

  const volumeId = input.volumeId ?? null;
  if (volumeId !== null) {
    await assertVolumeBelongsToNovel(volumeId, novelId);
  }

  const orderIndex =
    input.orderIndex !== undefined
      ? input.orderIndex
      : await getNextChapterOrderIndex(novelId);

  const baseSlug = input.slug ? input.slug : slugify(input.title);
  let candidateSlug = baseSlug;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
    try {
      const created = await createChapterRecord({
        novelId,
        volumeId,
        title: input.title,
        slug: candidateSlug,
        orderIndex,
      });

      appLogger.info("Chapter created successfully", {
        module: "chapters",
        action: "create",
        userId,
        novelId,
        chapterId: created.id,
        slugCollisionRetries: attempt,
      });

      return toChapterDetail(created);
    } catch (err) {
      if (isPgUniqueViolation(err) && attempt < MAX_SLUG_ATTEMPTS - 1) {
        candidateSlug = appendRandomSlugSuffix(baseSlug, 5);
        continue;
      }
      if (isPgUniqueViolation(err)) {
        throw conflictError("SLUG_ALREADY_EXISTS", "Unable to allocate a unique chapter slug");
      }
      throw err;
    }
  }

  throw conflictError("SLUG_ALREADY_EXISTS", "Unable to allocate a unique chapter slug");
}

export async function updateChapter(
  novelId: string,
  chapterId: string,
  userId: string,
  input: UpdateChapterInput,
): Promise<ChapterItem> {
  await assertNovelOwnership(novelId, userId, "update");

  const existing = await findChapterSummaryRecord(chapterId, novelId);
  if (!existing) {
    throw notFoundError("Chapter not found");
  }

  if (input.volumeId !== undefined && input.volumeId !== null) {
    await assertVolumeBelongsToNovel(input.volumeId, novelId);
  }

  const patch: {
    title?: string;
    slug?: string;
    volumeId?: string | null;
    orderIndex?: number;
  } = {};

  if (input.title !== undefined) patch.title = input.title;
  if (input.volumeId !== undefined) patch.volumeId = input.volumeId;
  if (input.orderIndex !== undefined) patch.orderIndex = input.orderIndex;

  if (input.slug !== undefined && input.slug !== existing.slug) {
    const conflicting = await findChapterBySlugInNovel(novelId, input.slug);
    if (conflicting && conflicting.id !== chapterId) {
      throw conflictError(
        "SLUG_ALREADY_EXISTS",
        "A chapter with this slug already exists in this novel",
      );
    }
    patch.slug = input.slug;
  }

  let updated: ChapterSummaryRecord | null;
  try {
    updated = await updateChapterMetaRecord(chapterId, novelId, patch);
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw conflictError(
        "SLUG_ALREADY_EXISTS",
        "A chapter with this slug already exists in this novel",
      );
    }
    throw err;
  }

  if (!updated) {
    throw notFoundError("Chapter not found");
  }

  appLogger.info("Chapter metadata updated successfully", {
    module: "chapters",
    action: "update",
    userId,
    novelId,
    chapterId,
  });

  return toChapterItem(updated);
}

export async function autoSaveChapterDraft(
  novelId: string,
  chapterId: string,
  userId: string,
  input: AutoSaveChapterDraftInput,
): Promise<ChapterDetail> {
  await assertNovelOwnership(novelId, userId, "autoSaveDraft");

  const existing = await findChapterSummaryRecord(chapterId, novelId);
  if (!existing) {
    throw notFoundError("Chapter not found");
  }

  // Only update wordCount while the chapter is still a draft so published
  // totalWords stays accurate until the updated draft is explicitly republished.
  const nextWordCount =
    existing.status === "draft" ? countEditorWords(input.draftContent) : undefined;

  const updated = await saveChapterDraftRecord(chapterId, novelId, {
    draftContent: input.draftContent,
    wordCount: nextWordCount,
  });

  if (!updated) {
    throw notFoundError("Chapter not found");
  }

  appLogger.info("Chapter draft auto-saved", {
    module: "chapters",
    action: "autoSaveDraft",
    userId,
    novelId,
    chapterId,
    status: updated.status,
    wordCount: updated.wordCount,
  });

  return toChapterDetail(updated);
}

export async function publishChapter(
  novelId: string,
  chapterId: string,
  userId: string,
): Promise<ChapterDetail> {
  await assertNovelOwnership(novelId, userId, "publish");

  const existing = await findChapterDetailRecord(chapterId, novelId);
  if (!existing) {
    throw notFoundError("Chapter not found");
  }

  const publishedContent = existing.draftContent;
  const wordCount = countEditorWords(publishedContent);
  const publishedAt = existing.publishedAt ?? new Date();

  const updated = await publishChapterRecord(chapterId, novelId, {
    publishedContent,
    wordCount,
    publishedAt,
  });

  if (!updated) {
    throw notFoundError("Chapter not found");
  }

  appLogger.info("Chapter published successfully", {
    module: "chapters",
    action: "publish",
    userId,
    novelId,
    chapterId,
    wordCount: updated.wordCount,
  });

  return toChapterDetail(updated);
}

export async function unpublishChapter(
  novelId: string,
  chapterId: string,
  userId: string,
): Promise<ChapterDetail> {
  await assertNovelOwnership(novelId, userId, "unpublish");

  const existing = await findChapterSummaryRecord(chapterId, novelId);
  if (!existing) {
    throw notFoundError("Chapter not found");
  }

  const updated = await unpublishChapterRecord(chapterId, novelId);
  if (!updated) {
    throw notFoundError("Chapter not found");
  }

  appLogger.info("Chapter unpublished successfully", {
    module: "chapters",
    action: "unpublish",
    userId,
    novelId,
    chapterId,
  });

  return toChapterDetail(updated);
}

export async function reorderChapters(
  novelId: string,
  userId: string,
  input: ReorderChaptersInput,
): Promise<ChapterItem[]> {
  await assertNovelOwnership(novelId, userId, "reorder");

  const uniqueIds = new Set(input.chapterIds);
  if (uniqueIds.size !== input.chapterIds.length) {
    throw badRequestError("Duplicate chapter IDs are not allowed");
  }

  const existingChapters = await listStudioChapterRecords(novelId);
  const existingIdSet = new Set(existingChapters.map((ch) => ch.id));

  const invalidIds = input.chapterIds.filter((id) => !existingIdSet.has(id));
  if (invalidIds.length > 0) {
    throw badRequestError("One or more chapter IDs do not belong to this novel", {
      invalidChapterIds: invalidIds,
    });
  }

  const updated = await reorderChapterRecords(novelId, input.chapterIds);

  appLogger.info("Chapters reordered successfully", {
    module: "chapters",
    action: "reorder",
    userId,
    novelId,
    count: input.chapterIds.length,
  });

  return updated.map(toChapterItem);
}

export async function deleteChapter(
  novelId: string,
  chapterId: string,
  userId: string,
): Promise<void> {
  await assertNovelOwnership(novelId, userId, "delete");

  const existing = await findChapterSummaryRecord(chapterId, novelId);
  if (!existing) {
    throw notFoundError("Chapter not found");
  }

  await deleteChapterRecord(chapterId, novelId);

  appLogger.info("Chapter deleted successfully", {
    module: "chapters",
    action: "delete",
    userId,
    novelId,
    chapterId,
  });
}
