import type {
  BookshelfQueryParams,
  PublicNovelsQueryParams,
  ReadingProgressQueryParams,
  StudioNovelsQueryParams,
} from "@/services";

function normalizeQueryKey(
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  if (!params) return "";
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
    .sort(([a], [b]) => a.localeCompare(b));

  const searchParams = new URLSearchParams();
  for (const [key, value] of entries) {
    searchParams.set(key, String(value).trim());
  }
  return searchParams.toString();
}

export const swrKeys = {
  publicNovelsList: (query?: PublicNovelsQueryParams) =>
    ["novels", "public", "list", normalizeQueryKey(query)] as const,

  publicNovelDetail: (slug: string) =>
    ["novels", "public", "detail", slug] as const,

  studioNovelsList: (query?: StudioNovelsQueryParams) =>
    ["novels", "studio", "list", normalizeQueryKey(query)] as const,

  studioNovelDetail: (novelId: string) =>
    ["novels", "studio", "detail", novelId] as const,

  novelVolumes: (novelId: string) =>
    ["volumes", novelId] as const,

  publicChaptersList: (novelSlug: string) =>
    ["chapters", "public", "list", novelSlug] as const,

  publicChapterReader: (novelSlug: string, chapterSlug: string) =>
    ["chapters", "public", "reader", novelSlug, chapterSlug] as const,

  studioChaptersList: (novelId: string) =>
    ["chapters", "studio", "list", novelId] as const,

  studioChapterDetail: (novelId: string, chapterId: string) =>
    ["chapters", "studio", "detail", novelId, chapterId] as const,

  bookshelfList: (query?: BookshelfQueryParams) =>
    ["library", "bookshelf", "list", normalizeQueryKey(query)] as const,

  readingProgressList: (query?: ReadingProgressQueryParams) =>
    ["library", "progress", "list", normalizeQueryKey(query)] as const,

  novelReadingProgress: (novelId: string) =>
    ["library", "progress", "detail", novelId] as const,
};

function isTuple(key: unknown): key is readonly unknown[] {
  return Array.isArray(key);
}

export const swrKeyMatchers = {
  isPublicNovelsList: (key: unknown): boolean =>
    isTuple(key) && key[0] === "novels" && key[1] === "public" && key[2] === "list",

  isPublicNovelDetail: (key: unknown, slug?: string): boolean =>
    isTuple(key) &&
    key[0] === "novels" &&
    key[1] === "public" &&
    key[2] === "detail" &&
    (slug === undefined || key[3] === slug),

  isStudioNovelsList: (key: unknown): boolean =>
    isTuple(key) && key[0] === "novels" && key[1] === "studio" && key[2] === "list",

  isStudioNovelDetail: (key: unknown, novelId?: string): boolean =>
    isTuple(key) &&
    key[0] === "novels" &&
    key[1] === "studio" &&
    key[2] === "detail" &&
    (novelId === undefined || key[3] === novelId),

  isPublicChapters: (key: unknown, novelSlug?: string): boolean =>
    isTuple(key) &&
    key[0] === "chapters" &&
    key[1] === "public" &&
    (novelSlug === undefined || key[3] === novelSlug),

  isBookshelfList: (key: unknown): boolean =>
    isTuple(key) && key[0] === "library" && key[1] === "bookshelf" && key[2] === "list",

  isReadingProgressList: (key: unknown): boolean =>
    isTuple(key) && key[0] === "library" && key[1] === "progress" && key[2] === "list",
};
