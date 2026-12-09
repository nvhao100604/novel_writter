import { z } from "zod";

export const editorMarkSchema = z.object({
  type: z.string(),
  attrs: z.record(z.string(), z.unknown()).optional(),
});

export type EditorMark = z.infer<typeof editorMarkSchema>;

export type EditorNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: EditorNode[];
  marks?: EditorMark[];
  text?: string;
};

export const editorNodeSchema: z.ZodType<EditorNode> = z.lazy(() =>
  z.object({
    type: z.string(),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(editorNodeSchema).optional(),
    marks: z.array(editorMarkSchema).optional(),
    text: z.string().optional(),
  })
);

export const editorDocumentSchema = z.object({
  type: z.literal("doc"),
  content: z.array(editorNodeSchema).default([]),
});

export type EditorDocument = z.infer<typeof editorDocumentSchema>;