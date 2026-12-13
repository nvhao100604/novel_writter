"use client";

import type { EditorDocument, EditorMark, EditorNode } from "@repo/contracts";
import { Bold, Italic, Minus, Quote } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderInlineNodesToHtml(nodes: EditorNode[] | undefined): string {
  if (!nodes || nodes.length === 0) return "";

  return nodes
    .map((node) => {
      if (node.type === "hardBreak") {
        return "<br />";
      }

      if (node.type === "text") {
        let html = escapeHtml(node.text ?? "");
        const marks = node.marks ?? [];
        for (const mark of marks) {
          if (mark.type === "bold" || mark.type === "strong") {
            html = `<strong>${html}</strong>`;
          } else if (mark.type === "italic" || mark.type === "em") {
            html = `<em>${html}</em>`;
          }
        }
        return html;
      }

      return renderInlineNodesToHtml(node.content);
    })
    .join("");
}

function editorDocumentToHtml(doc: EditorDocument): string {
  if (!doc.content || doc.content.length === 0) {
    return "<p><br /></p>";
  }

  return doc.content
    .map((node) => {
      if (node.type === "horizontalRule") {
        return '<hr data-scene-break="true" />';
      }

      if (node.type === "blockquote") {
        const inner = (node.content ?? [])
          .map((child) => `<p>${renderInlineNodesToHtml(child.content) || "<br />"}</p>`)
          .join("");
        return `<blockquote>${inner || "<p><br /></p>"}</blockquote>`;
      }

      if (node.type === "heading") {
        const inner = renderInlineNodesToHtml(node.content);
        return `<h3>${inner || "<br />"}</h3>`;
      }

      const inner = renderInlineNodesToHtml(node.content);
      return `<p>${inner || "<br />"}</p>`;
    })
    .join("");
}

function collectInlineNodes(
  domNode: Node,
  activeMarks: EditorMark[],
  out: EditorNode[],
): void {
  if (domNode.nodeType === Node.TEXT_NODE) {
    const text = domNode.textContent ?? "";
    if (text.length > 0) {
      out.push(
        activeMarks.length > 0
          ? { type: "text", text, marks: [...activeMarks] }
          : { type: "text", text },
      );
    }
    return;
  }

  if (domNode.nodeType !== Node.ELEMENT_NODE) {
    return;
  }

  const el = domNode as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") {
    out.push({ type: "hardBreak" });
    return;
  }

  const nextMarks = [...activeMarks];
  if ((tag === "strong" || tag === "b") && !nextMarks.some((m) => m.type === "bold")) {
    nextMarks.push({ type: "bold" });
  }
  if ((tag === "em" || tag === "i") && !nextMarks.some((m) => m.type === "italic")) {
    nextMarks.push({ type: "italic" });
  }

  for (const child of Array.from(el.childNodes)) {
    collectInlineNodes(child, nextMarks, out);
  }
}

function parseBlockElement(el: HTMLElement): EditorNode | null {
  const tag = el.tagName.toLowerCase();

  if (tag === "hr") {
    return { type: "horizontalRule" };
  }

  if (tag === "blockquote") {
    const paragraphs: EditorNode[] = [];
    for (const child of Array.from(el.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const childEl = child as HTMLElement;
        const inline: EditorNode[] = [];
        collectInlineNodes(childEl, [], inline);
        paragraphs.push({
          type: "paragraph",
          ...(inline.length > 0 ? { content: inline } : {}),
        });
      } else if (child.nodeType === Node.TEXT_NODE && (child.textContent ?? "").trim()) {
        paragraphs.push({
          type: "paragraph",
          content: [{ type: "text", text: child.textContent ?? "" }],
        });
      }
    }
    if (paragraphs.length === 0) {
      paragraphs.push({ type: "paragraph" });
    }
    return { type: "blockquote", content: paragraphs };
  }

  const inline: EditorNode[] = [];
  collectInlineNodes(el, [], inline);

  // Strip trailing single synthetic <br /> from empty paragraphs.
  const cleanedInline =
    inline.length === 1 && inline[0]?.type === "hardBreak" ? [] : inline;

  if (tag === "h1" || tag === "h2" || tag === "h3") {
    return {
      type: "heading",
      attrs: { level: Number(tag.slice(1)) },
      ...(cleanedInline.length > 0 ? { content: cleanedInline } : {}),
    };
  }

  return {
    type: "paragraph",
    ...(cleanedInline.length > 0 ? { content: cleanedInline } : {}),
  };
}

function domToEditorDocument(root: HTMLElement): EditorDocument {
  const blocks: EditorNode[] = [];

  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent ?? "";
      if (text.trim().length > 0) {
        blocks.push({
          type: "paragraph",
          content: [{ type: "text", text }],
        });
      }
      continue;
    }

    if (child.nodeType === Node.ELEMENT_NODE) {
      const parsed = parseBlockElement(child as HTMLElement);
      if (parsed) {
        blocks.push(parsed);
      }
    }
  }

  // If the entire editor is just a single empty paragraph, represent as empty doc.
  if (
    blocks.length === 1 &&
    blocks[0]?.type === "paragraph" &&
    (!blocks[0].content || blocks[0].content.length === 0)
  ) {
    return { type: "doc", content: [] };
  }

  return { type: "doc", content: blocks };
}

export interface ManuscriptEditorProps {
  value: EditorDocument;
  onChange: (nextDoc: EditorDocument) => void;
  /** Increment or change when external content (chapter switch / draft restore) should hydrate the DOM. */
  hydrationKey: string;
}

export function ManuscriptEditor({
  value,
  onChange,
  hydrationKey,
}: ManuscriptEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const isComposingRef = useRef(false);
  const [isEmpty, setIsEmpty] = useState(
    !value.content || value.content.length === 0,
  );

  // Hydrate DOM only when hydrationKey changes (never while typing).
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = editorDocumentToHtml(value);
    setIsEmpty(!value.content || value.content.length === 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrationKey]);

  const emitChange = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const doc = domToEditorDocument(el);
    setIsEmpty(doc.content.length === 0);
    onChange(doc);
  }, [onChange]);

  const runFormatCommand = useCallback(
    (command: string, commandValue?: string) => {
      const el = editorRef.current;
      if (!el) return;
      el.focus();
      document.execCommand(command, false, commandValue);
      emitChange();
    },
    [emitChange],
  );

  const insertSceneBreak = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(
      "insertHTML",
      false,
      '<hr data-scene-break="true" /><p><br /></p>',
    );
    emitChange();
  }, [emitChange]);

  const toggleQuote = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const currentBlock = document.queryCommandValue("formatBlock").toLowerCase();
    document.execCommand(
      "formatBlock",
      false,
      currentBlock === "blockquote" ? "p" : "blockquote",
    );
    emitChange();
  }, [emitChange]);

  return (
    <div className="space-y-6">
      {/* Subtle borderless formatting controls tucked at the top of the sheet */}
      <div
        role="toolbar"
        aria-label="Formatting tools"
        className="flex flex-wrap items-center justify-center gap-1 font-sans text-xs text-[#775144]"
      >
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            runFormatCommand("bold");
          }}
          title="Bold (Ctrl+B)"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition hover:bg-[#2A0800]/8 hover:text-[#2A0800]"
        >
          <Bold aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Bold</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            runFormatCommand("italic");
          }}
          title="Italic (Ctrl+I)"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition hover:bg-[#2A0800]/8 hover:text-[#2A0800]"
        >
          <Italic aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Italic</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            toggleQuote();
          }}
          title="Quote"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition hover:bg-[#2A0800]/8 hover:text-[#2A0800]"
        >
          <Quote aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Quote</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            insertSceneBreak();
          }}
          title="Insert Scene Break (***)"
          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 transition hover:bg-[#2A0800]/8 hover:text-[#2A0800]"
        >
          <Minus aria-hidden="true" className="h-3.5 w-3.5" />
          <span>Scene Break ***</span>
        </button>
      </div>

      {/* Tactile Serif prose writing surface */}
      <div className="relative">
        {isEmpty ? (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 font-serif text-lg italic leading-[1.9] text-[#775144]/55"
          >
            Bắt đầu viết câu chuyện của bạn trên trang giấy này...
          </p>
        ) : null}

        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Chapter prose editor"
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onCompositionEnd={() => {
            isComposingRef.current = false;
            emitChange();
          }}
          onInput={() => {
            if (!isComposingRef.current) {
              emitChange();
            }
          }}
          className="manuscript-prose min-h-[54vh] font-serif text-lg leading-[1.9] text-[#2A0800] focus:outline-none [&_blockquote]:my-5 [&_blockquote]:border-l-2 [&_blockquote]:border-[#775144]/40 [&_blockquote]:pl-5 [&_blockquote]:italic [&_blockquote]:text-[#2A0800]/85 [&_h3]:my-4 [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-bold [&_hr]:my-8 [&_hr]:border-0 [&_hr]:text-center [&_hr]:after:font-serif [&_hr]:after:text-base [&_hr]:after:tracking-[0.6em] [&_hr]:after:text-[#775144] [&_hr]:after:content-['***'] [&_p]:mb-5"
        />
      </div>
    </div>
  );
}
