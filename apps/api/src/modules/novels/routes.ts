import {
  createNovelInputSchema,
  deleteResponseSchema,
  novelDetailResponseSchema,
  novelListQuerySchema,
  novelListResponseSchema,
  novelResponseSchema,
  studioNovelListQuerySchema,
  updateNovelInputSchema,
} from "@repo/contracts";
import { Hono } from "hono";
import {
  parseJsonBody,
  parseQuery,
  parseSlugParam,
  parseUuidParam,
} from "../../infrastructure/http/validation.js";
import { optionalAuth, requireAuth } from "../auth/middleware.js";
import {
  createNovel,
  deleteNovel,
  getPublicNovelBySlug,
  getStudioNovelById,
  listPublicNovels,
  listStudioNovels,
  updateNovel,
} from "./service.js";

export const novelsRoutes = new Hono()
  .get("/", async (c) => {
    const query = parseQuery(c, novelListQuerySchema);
    const result = await listPublicNovels(query);
    return c.json(novelListResponseSchema.parse(result), 200);
  })
  .post("/", requireAuth, async (c) => {
    const input = await parseJsonBody(c, createNovelInputSchema);
    const novel = await createNovel(c.get("userId"), input);
    return c.json(novelResponseSchema.parse({ novel }), 201);
  })
  .get("/:slug", optionalAuth, async (c) => {
    const slug = parseSlugParam(c, "slug");
    const novel = await getPublicNovelBySlug(slug, c.get("userId"));
    return c.json(novelDetailResponseSchema.parse({ novel }), 200);
  })
  .patch("/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const input = await parseJsonBody(c, updateNovelInputSchema);
    const novel = await updateNovel(novelId, c.get("userId"), input);
    return c.json(novelResponseSchema.parse({ novel }), 200);
  })
  .delete("/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    await deleteNovel(novelId, c.get("userId"));
    return c.json(deleteResponseSchema.parse({ success: true }), 200);
  });

export const studioNovelsRoutes = new Hono()
  .get("/", requireAuth, async (c) => {
    const query = parseQuery(c, studioNovelListQuerySchema);
    const result = await listStudioNovels(c.get("userId"), query);
    return c.json(novelListResponseSchema.parse(result), 200);
  })
  .get("/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const novel = await getStudioNovelById(novelId, c.get("userId"));
    return c.json(novelDetailResponseSchema.parse({ novel }), 200);
  });
