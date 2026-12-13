import {
  editorDocumentSchema,
  type EditorDocument,
  type EditorNode,
} from "@repo/contracts";

export const EMPTY_EDITOR_DOCUMENT: EditorDocument = {
  type: "doc",
  content: [],
};

const BLOCK_NODE_TYPES = new Set([
  "doc",
  "paragraph",
  "heading",
  "blockquote",
  "codeBlock",
  "bulletList",
  "orderedList",
  "listItem",
  "horizontalRule",
  "hardBreak",
]);

function collectNodeText(node: EditorNode, parts: string[]): void {
  if (typeof node.text === "string" && node.text.length > 0) {
    parts.push(node.text);
  }

  if (Array.isArray(node.content) && node.content.length > 0) {
    for (const child of node.content) {
      collectNodeText(child, parts);
    }
  }

  if (BLOCK_NODE_TYPES.has(node.type)) {
    parts.push("\n");
  }
}

/**
 * Recursively extracts plain text from an EditorDocument AST.
 * Mirrors the backend extraction logic in apps/api.
 */
export function extractPlainText(doc: EditorDocument | null | undefined): string {
  if (!doc || !Array.isArray(doc.content)) {
    return "";
  }

  const parts: string[] = [];
  for (const node of doc.content) {
    collectNodeText(node, parts);
  }

  return parts.join("").replace(/\s+/g, " ").trim();
}

/**
 * Computes an accurate word count from an EditorDocument (Unicode / Vietnamese aware).
 * Mirrors the backend word-counting logic in apps/api.
 */
export function countEditorWords(doc: EditorDocument | null | undefined): number {
  const plainText = extractPlainText(doc);
  if (plainText.length === 0) {
    return 0;
  }

  const matches = plainText.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}

export const DEFAULT_WORDS_PER_PAGE = 300;

export interface PageProgress {
  estimatedPages: number;
  wordsInCurrentPage: number;
  wordsRemainingInPage: number;
}

function normalizeWordsPerPage(wordsPerPage: number): number {
  if (!Number.isFinite(wordsPerPage) || wordsPerPage <= 0) {
    return DEFAULT_WORDS_PER_PAGE;
  }
  return Math.max(1, Math.floor(wordsPerPage));
}

function normalizeWordCount(wordCount: number): number {
  if (!Number.isFinite(wordCount) || wordCount <= 0) {
    return 0;
  }
  return Math.floor(wordCount);
}

/**
 * Estimates the number of printed pages for a given word count.
 * Always returns at least 1.
 */
export function estimatePageCount(
  wordCount: number,
  wordsPerPage = DEFAULT_WORDS_PER_PAGE,
): number {
  const safeWordsPerPage = normalizeWordsPerPage(wordsPerPage);
  const safeWordCount = normalizeWordCount(wordCount);
  return Math.max(1, Math.ceil(safeWordCount / safeWordsPerPage));
}

/**
 * Computes estimated page count and current-page word progress for editor footers.
 */
export function getPageProgress(
  wordCount: number,
  wordsPerPage = DEFAULT_WORDS_PER_PAGE,
): PageProgress {
  const safeWordsPerPage = normalizeWordsPerPage(wordsPerPage);
  const safeWordCount = normalizeWordCount(wordCount);
  const estimatedPages = Math.max(1, Math.ceil(safeWordCount / safeWordsPerPage));
  const remainder = safeWordCount % safeWordsPerPage;
  const wordsInCurrentPage =
    safeWordCount === 0 ? 0 : remainder === 0 ? safeWordsPerPage : remainder;
  const wordsRemainingInPage = safeWordsPerPage - wordsInCurrentPage;

  return {
    estimatedPages,
    wordsInCurrentPage,
    wordsRemainingInPage,
  };
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));

  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
    .join(",")}}`;
}

/**
 * Deterministic structural comparison for EditorDocument instances.
 */
export function areEditorDocumentsEqual(
  a: EditorDocument | null | undefined,
  b: EditorDocument | null | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return stableStringify(a) === stableStringify(b);
}

export interface LocalChapterDraft {
  title: string;
  draftContent: EditorDocument;
  savedAt: string;
}

function getLocalDraftStorageKey(chapterId: string): string {
  return `novel_writter:chapter_draft:${chapterId}`;
}

function isBrowserStorageAvailable(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readLocalChapterDraft(chapterId: string): LocalChapterDraft | null {
  if (!chapterId || !isBrowserStorageAvailable()) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(getLocalDraftStorageKey(chapterId));
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.title !== "string" ||
      typeof candidate.savedAt !== "string"
    ) {
      return null;
    }

    const docResult = editorDocumentSchema.safeParse(candidate.draftContent);
    if (!docResult.success) {
      return null;
    }

    return {
      title: candidate.title,
      draftContent: docResult.data,
      savedAt: candidate.savedAt,
    };
  } catch (err) {
    console.warn("[editor] Failed to read local chapter draft backup", {
      chapterId,
      reason: err instanceof Error ? err.message : "Storage error",
    });
    return null;
  }
}

export function writeLocalChapterDraft(
  chapterId: string,
  draft: LocalChapterDraft,
): void {
  if (!chapterId || !isBrowserStorageAvailable()) {
    return;
  }

  try {
    window.localStorage.setItem(
      getLocalDraftStorageKey(chapterId),
      JSON.stringify(draft),
    );
  } catch (err) {
    console.warn("[editor] Failed to write local chapter draft backup", {
      chapterId,
      reason: err instanceof Error ? err.message : "Storage quota or privacy error",
    });
  }
}

export function clearLocalChapterDraft(chapterId: string): void {
  if (!chapterId || !isBrowserStorageAvailable()) {
    return;
  }

  try {
    window.localStorage.removeItem(getLocalDraftStorageKey(chapterId));
  } catch (err) {
    console.warn("[editor] Failed to clear local chapter draft backup", {
      chapterId,
      reason: err instanceof Error ? err.message : "Storage error",
    });
  }
}
