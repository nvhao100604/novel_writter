import type {
  CreateNovelInput,
  NovelDetail,
  NovelItem,
  NovelListQuery,
  NovelListResponse,
  StudioNovelListQuery,
  UpdateNovelInput,
} from "@repo/contracts";
import {
  badRequestError,
  conflictError,
  forbiddenError,
  notFoundError,
} from "../../infrastructure/http/errors.js";
import { appLogger } from "../../infrastructure/logger.js";
import {
  appendRandomSlugSuffix,
  slugify,
} from "../../infrastructure/utils/slug.js";
import {
  createNovelRecord,
  deleteNovelRecord,
  findNovelBySlug,
  findNovelDetailById,
  findNovelDetailBySlug,
  findNovelOwnershipById,
  listPublicNovelRecords,
  listStudioNovelRecords,
  updateNovelRecord,
  type NovelDetailRecord,
  type NovelRecord,
} from "./repository.js";

const MAX_SLUG_ATTEMPTS = 6;

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { code?: unknown; cause?: { code?: unknown } };
  return candidate.code === "23505" || candidate.cause?.code === "23505";
}

function toNovelItem(record: NovelRecord): NovelItem {
  return {
    id: record.id,
    authorId: record.authorId,
    title: record.title,
    slug: record.slug,
    synopsis: record.synopsis,
    coverUrl: record.coverUrl,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function toNovelDetail(record: NovelDetailRecord): NovelDetail {
  return {
    ...toNovelItem(record),
    author: {
      id: record.author.id,
      username: record.author.username,
      displayName: record.author.displayName,
      avatarUrl: record.author.avatarUrl,
    },
    totalChapters: record.totalChapters,
    totalWords: record.totalWords,
  };
}

export async function listPublicNovels(
  query: NovelListQuery,
): Promise<NovelListResponse> {
  if (query.status === "draft") {
    throw badRequestError("Draft status is not allowed on public novel listing");
  }

  const { items, total } = await listPublicNovelRecords({
    page: query.page,
    limit: query.limit,
    status: query.status,
    authorId: query.authorId,
    search: query.search,
  });

  return {
    items: items.map(toNovelItem),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getPublicNovelBySlug(
  slug: string,
  requesterUserId: string | null,
): Promise<NovelDetail> {
  const novel = await findNovelDetailBySlug(slug);
  if (!novel) {
    throw notFoundError("Novel not found");
  }

  if (novel.status === "draft" && novel.authorId !== requesterUserId) {
    throw notFoundError("Novel not found");
  }

  return toNovelDetail(novel);
}

export async function listStudioNovels(
  userId: string,
  query: StudioNovelListQuery,
): Promise<NovelListResponse> {
  const { items, total } = await listStudioNovelRecords({
    authorId: userId,
    page: query.page,
    limit: query.limit,
    status: query.status,
    search: query.search,
  });

  return {
    items: items.map(toNovelItem),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
    },
  };
}

export async function getStudioNovelById(
  novelId: string,
  userId: string,
): Promise<NovelDetail> {
  const novel = await findNovelDetailById(novelId);
  if (!novel) {
    throw notFoundError("Novel not found");
  }

  if (novel.authorId !== userId) {
    appLogger.warn("Studio novel access denied: non-owner", {
      module: "novels",
      action: "getStudioNovel",
      userId,
      novelId,
    });
    throw forbiddenError("You do not have permission to access this novel");
  }

  return toNovelDetail(novel);
}

export async function createNovel(
  userId: string,
  input: CreateNovelInput,
): Promise<NovelItem> {
  const baseSlug = input.slug ? input.slug : slugify(input.title);
  let candidateSlug = baseSlug;

  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
    try {
      const created = await createNovelRecord({
        authorId: userId,
        title: input.title,
        slug: candidateSlug,
        synopsis: input.synopsis ?? null,
        coverUrl: input.coverUrl ?? null,
        status: input.status,
      });

      appLogger.info("Novel created successfully", {
        module: "novels",
        action: "create",
        userId,
        novelId: created.id,
        slugCollisionRetries: attempt,
      });

      return toNovelItem(created);
    } catch (err) {
      if (isPgUniqueViolation(err) && attempt < MAX_SLUG_ATTEMPTS - 1) {
        candidateSlug = appendRandomSlugSuffix(baseSlug, 5);
        continue;
      }
      if (isPgUniqueViolation(err)) {
        throw conflictError("SLUG_ALREADY_EXISTS", "Unable to allocate a unique slug");
      }
      throw err;
    }
  }

  throw conflictError("SLUG_ALREADY_EXISTS", "Unable to allocate a unique slug");
}

export async function updateNovel(
  novelId: string,
  userId: string,
  input: UpdateNovelInput,
): Promise<NovelItem> {
  const existing = await findNovelOwnershipById(novelId);
  if (!existing) {
    throw notFoundError("Novel not found");
  }

  if (existing.authorId !== userId) {
    appLogger.warn("Novel update denied: non-owner", {
      module: "novels",
      action: "update",
      userId,
      novelId,
    });
    throw forbiddenError("You do not have permission to modify this novel");
  }

  const patch: {
    title?: string;
    slug?: string;
    synopsis?: string | null;
    coverUrl?: string | null;
    status?: UpdateNovelInput["status"];
  } = {};

  if (input.title !== undefined) patch.title = input.title;
  if (input.synopsis !== undefined) patch.synopsis = input.synopsis;
  if (input.coverUrl !== undefined) patch.coverUrl = input.coverUrl;
  if (input.status !== undefined) patch.status = input.status;

  if (input.slug !== undefined && input.slug !== existing.slug) {
    const conflicting = await findNovelBySlug(input.slug);
    if (conflicting && conflicting.id !== novelId) {
      throw conflictError("SLUG_ALREADY_EXISTS", "A novel with this slug already exists");
    }
    patch.slug = input.slug;
  }

  let updated: NovelRecord | null;
  try {
    updated = await updateNovelRecord(novelId, patch);
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw conflictError("SLUG_ALREADY_EXISTS", "A novel with this slug already exists");
    }
    throw err;
  }

  if (!updated) {
    throw notFoundError("Novel not found");
  }

  appLogger.info("Novel updated successfully", {
    module: "novels",
    action: "update",
    userId,
    novelId,
  });

  return toNovelItem(updated);
}

export async function deleteNovel(novelId: string, userId: string): Promise<void> {
  const existing = await findNovelOwnershipById(novelId);
  if (!existing) {
    throw notFoundError("Novel not found");
  }

  if (existing.authorId !== userId) {
    appLogger.warn("Novel delete denied: non-owner", {
      module: "novels",
      action: "delete",
      userId,
      novelId,
    });
    throw forbiddenError("You do not have permission to delete this novel");
  }

  await deleteNovelRecord(novelId);

  appLogger.info("Novel deleted successfully", {
    module: "novels",
    action: "delete",
    userId,
    novelId,
  });
}
