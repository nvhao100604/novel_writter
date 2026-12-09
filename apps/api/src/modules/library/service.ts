import type {
  BookshelfItem,
  BookshelfListResponse,
  BookshelfQuery,
  PaginationQuery,
  ReadingProgressItem,
  ReadingProgressListResponse,
  UpdateBookshelfInput,
  UpdateReadingProgressInput,
} from "@repo/contracts";
import {
  badRequestError,
  notFoundError,
} from "../../infrastructure/http/errors.js";
import { appLogger } from "../../infrastructure/logger.js";
import {
  deleteBookshelfRecord,
  deleteReadingProgressRecord,
  findChapterForProgress,
  findNovelForLibrary,
  findReadingProgressRecord,
  listBookshelfRecords,
  listReadingProgressRecords,
  upsertBookshelfRecord,
  upsertReadingProgressRecord,
  type BookshelfWithNovelRecord,
  type ReadableNovelRecord,
  type ReadingProgressWithSnippetsRecord,
} from "./repository.js";

function toBookshelfItem(record: BookshelfWithNovelRecord): BookshelfItem {
  return {
    id: record.id,
    userId: record.userId,
    novelId: record.novelId,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    novel: {
      id: record.novel.id,
      authorId: record.novel.authorId,
      title: record.novel.title,
      slug: record.novel.slug,
      synopsis: record.novel.synopsis,
      coverUrl: record.novel.coverUrl,
      status: record.novel.status,
      createdAt: record.novel.createdAt.toISOString(),
      updatedAt: record.novel.updatedAt.toISOString(),
    },
  };
}

function toReadingProgressItem(
  record: ReadingProgressWithSnippetsRecord,
): ReadingProgressItem {
  return {
    id: record.id,
    userId: record.userId,
    novelId: record.novelId,
    chapterId: record.chapterId,
    scrollOffset: record.scrollOffset,
    updatedAt: record.updatedAt.toISOString(),
    novel: {
      id: record.novel.id,
      title: record.novel.title,
      slug: record.novel.slug,
      coverUrl: record.novel.coverUrl,
      status: record.novel.status,
    },
    chapter: {
      id: record.chapter.id,
      title: record.chapter.title,
      slug: record.chapter.slug,
      orderIndex: record.chapter.orderIndex,
    },
  };
}

async function assertNovelReadable(
  novelId: string,
  userId: string,
): Promise<ReadableNovelRecord> {
  const novel = await findNovelForLibrary(novelId);
  if (!novel || (novel.status === "draft" && novel.authorId !== userId)) {
    throw notFoundError("Novel not found");
  }
  return novel;
}

export async function listUserBookshelf(
  userId: string,
  query: BookshelfQuery,
): Promise<BookshelfListResponse> {
  const { items, total } = await listBookshelfRecords({
    userId,
    page: query.page,
    limit: query.limit,
    status: query.status,
  });

  return {
    items: items.map(toBookshelfItem),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function upsertUserBookshelf(
  userId: string,
  novelId: string,
  input: UpdateBookshelfInput,
): Promise<BookshelfItem> {
  const novel = await assertNovelReadable(novelId, userId);

  const saved = await upsertBookshelfRecord({
    userId,
    novelId,
    status: input.status,
  });

  appLogger.info("Bookshelf item upserted", {
    module: "library",
    action: "upsertBookshelf",
    userId,
    novelId,
    status: saved.status,
  });

  return toBookshelfItem({
    ...saved,
    novel,
  });
}

export async function removeUserBookshelf(
  userId: string,
  novelId: string,
): Promise<void> {
  const deleted = await deleteBookshelfRecord(userId, novelId);
  if (!deleted) {
    throw notFoundError("Bookshelf entry not found");
  }

  appLogger.info("Bookshelf item removed", {
    module: "library",
    action: "deleteBookshelf",
    userId,
    novelId,
  });
}

export async function listUserReadingProgress(
  userId: string,
  query: PaginationQuery,
): Promise<ReadingProgressListResponse> {
  const { items, total } = await listReadingProgressRecords({
    userId,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: items.map(toReadingProgressItem),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getUserReadingProgress(
  userId: string,
  novelId: string,
): Promise<ReadingProgressItem | null> {
  const record = await findReadingProgressRecord(userId, novelId);
  return record ? toReadingProgressItem(record) : null;
}

export async function upsertUserReadingProgress(
  userId: string,
  novelId: string,
  input: UpdateReadingProgressInput,
): Promise<ReadingProgressItem> {
  const novel = await assertNovelReadable(novelId, userId);

  const chapter = await findChapterForProgress(input.chapterId);
  if (!chapter || chapter.novelId !== novelId) {
    throw badRequestError("Chapter does not belong to this novel", {
      chapterId: input.chapterId,
    });
  }

  if (chapter.status !== "published") {
    throw badRequestError("Cannot save reading progress for an unpublished chapter", {
      chapterId: input.chapterId,
    });
  }

  const saved = await upsertReadingProgressRecord({
    userId,
    novelId,
    chapterId: input.chapterId,
    scrollOffset: input.scrollOffset,
  });

  appLogger.info("Reading progress upserted", {
    module: "library",
    action: "upsertProgress",
    userId,
    novelId,
    chapterId: saved.chapterId,
  });

  return toReadingProgressItem({
    ...saved,
    novel: {
      id: novel.id,
      title: novel.title,
      slug: novel.slug,
      coverUrl: novel.coverUrl,
      status: novel.status,
    },
    chapter: {
      id: chapter.id,
      title: chapter.title,
      slug: chapter.slug,
      orderIndex: chapter.orderIndex,
    },
  });
}

export async function removeUserReadingProgress(
  userId: string,
  novelId: string,
): Promise<void> {
  const deleted = await deleteReadingProgressRecord(userId, novelId);
  if (!deleted) {
    throw notFoundError("Reading progress not found");
  }

  appLogger.info("Reading progress removed", {
    module: "library",
    action: "deleteProgress",
    userId,
    novelId,
  });
}
