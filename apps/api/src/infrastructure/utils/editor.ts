import type { EditorDocument, EditorNode } from "@repo/contracts";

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
 * Recursively extracts plain text from a rich-text EditorDocument AST.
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
 */
export function countEditorWords(doc: EditorDocument | null | undefined): number {
  const plainText = extractPlainText(doc);
  if (plainText.length === 0) {
    return 0;
  }

  const matches = plainText.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}
