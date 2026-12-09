import {
  autoSaveChapterDraftSchema,
  chapterDetailResponseSchema,
  chapterListResponseSchema,
  chapterReaderResponseSchema,
  chapterResponseSchema,
  createChapterInputSchema,
  deleteResponseSchema,
  reorderChaptersInputSchema,
  updateChapterInputSchema,
} from "@repo/contracts";
import { Hono } from "hono";
import {
  parseJsonBody,
  parseSlugParam,
  parseUuidParam,
} from "../../infrastructure/http/validation.js";
import { requireAuth } from "../auth/middleware.js";
import {
  autoSaveChapterDraft,
  createChapter,
  deleteChapter,
  getPublicChapterReader,
  getStudioChapter,
  listPublicChapters,
  listStudioChapters,
  publishChapter,
  reorderChapters,
  unpublishChapter,
  updateChapter,
} from "./service.js";

export const publicChaptersRoutes = new Hono()
  .get("/", async (c) => {
    const novelSlug = parseSlugParam(c, "novelSlug");
    const items = await listPublicChapters(novelSlug);
    return c.json(chapterListResponseSchema.parse({ items }), 200);
  })
  .get("/:chapterSlug", async (c) => {
    const novelSlug = parseSlugParam(c, "novelSlug");
    const chapterSlug = parseSlugParam(c, "chapterSlug");
    const chapter = await getPublicChapterReader(novelSlug, chapterSlug);
    return c.json(chapterReaderResponseSchema.parse({ chapter }), 200);
  });

export const studioChaptersRoutes = new Hono()
  .get("/", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const items = await listStudioChapters(novelId, c.get("userId"));
    return c.json(chapterListResponseSchema.parse({ items }), 200);
  })
  .post("/", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const input = await parseJsonBody(c, createChapterInputSchema);
    const chapter = await createChapter(novelId, c.get("userId"), input);
    return c.json(chapterDetailResponseSchema.parse({ chapter }), 201);
  })
  .put("/reorder", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const input = await parseJsonBody(c, reorderChaptersInputSchema);
    const items = await reorderChapters(novelId, c.get("userId"), input);
    return c.json(chapterListResponseSchema.parse({ items }), 200);
  })
  .get("/:chapterId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const chapterId = parseUuidParam(c, "chapterId");
    const chapter = await getStudioChapter(novelId, chapterId, c.get("userId"));
    return c.json(chapterDetailResponseSchema.parse({ chapter }), 200);
  })
  .patch("/:chapterId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const chapterId = parseUuidParam(c, "chapterId");
    const input = await parseJsonBody(c, updateChapterInputSchema);
    const chapter = await updateChapter(novelId, chapterId, c.get("userId"), input);
    return c.json(chapterResponseSchema.parse({ chapter }), 200);
  })
  .put("/:chapterId/draft", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const chapterId = parseUuidParam(c, "chapterId");
    const input = await parseJsonBody(c, autoSaveChapterDraftSchema);
    const chapter = await autoSaveChapterDraft(
      novelId,
      chapterId,
      c.get("userId"),
      input,
    );
    return c.json(chapterDetailResponseSchema.parse({ chapter }), 200);
  })
  .post("/:chapterId/publish", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const chapterId = parseUuidParam(c, "chapterId");
    const chapter = await publishChapter(novelId, chapterId, c.get("userId"));
    return c.json(chapterDetailResponseSchema.parse({ chapter }), 200);
  })
  .post("/:chapterId/unpublish", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const chapterId = parseUuidParam(c, "chapterId");
    const chapter = await unpublishChapter(novelId, chapterId, c.get("userId"));
    return c.json(chapterDetailResponseSchema.parse({ chapter }), 200);
  })
  .delete("/:chapterId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const chapterId = parseUuidParam(c, "chapterId");
    await deleteChapter(novelId, chapterId, c.get("userId"));
    return c.json(deleteResponseSchema.parse({ success: true }), 200);
  });
