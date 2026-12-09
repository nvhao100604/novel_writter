import { randomBytes } from "node:crypto";

const MAX_SLUG_LENGTH = 200;
const SUFFIX_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/**
 * Converts arbitrary text (including Vietnamese diacritics and đ/Đ) into a
 * clean lowercase ASCII hyphenated slug.
 */
export function slugify(input: string, maxLength = MAX_SLUG_LENGTH): string {
  const normalized = input
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  const safeBase = normalized.length > 0 ? normalized : "novel";
  if (safeBase.length <= maxLength) {
    return safeBase;
  }

  return safeBase.slice(0, maxLength).replace(/-+$/g, "") || "novel";
}

export function generateRandomSlugSuffix(length = 5): string {
  const bytes = randomBytes(length);
  let suffix = "";
  for (let i = 0; i < length; i++) {
    const byte = bytes[i] ?? 0;
    suffix += SUFFIX_ALPHABET[byte % SUFFIX_ALPHABET.length];
  }
  return suffix;
}

export function appendRandomSlugSuffix(baseSlug: string, suffixLength = 5): string {
  const suffix = generateRandomSlugSuffix(suffixLength);
  const maxBaseLength = MAX_SLUG_LENGTH - suffixLength - 1;
  const trimmedBase =
    baseSlug.length > maxBaseLength
      ? baseSlug.slice(0, maxBaseLength).replace(/-+$/g, "") || "novel"
      : baseSlug;

  return `${trimmedBase}-${suffix}`;
}
