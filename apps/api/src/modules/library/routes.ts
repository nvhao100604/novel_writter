import {
  bookshelfListResponseSchema,
  bookshelfQuerySchema,
  bookshelfResponseSchema,
  deleteResponseSchema,
  paginationQuerySchema,
  readingProgressListResponseSchema,
  readingProgressResponseSchema,
  updateBookshelfInputSchema,
  updateReadingProgressInputSchema,
} from "@repo/contracts";
import { Hono } from "hono";
import {
  parseJsonBody,
  parseQuery,
  parseUuidParam,
} from "../../infrastructure/http/validation.js";
import { requireAuth } from "../auth/middleware.js";
import {
  getUserReadingProgress,
  listUserBookshelf,
  listUserReadingProgress,
  removeUserBookshelf,
  removeUserReadingProgress,
  upsertUserBookshelf,
  upsertUserReadingProgress,
} from "./service.js";

export const libraryRoutes = new Hono()
  .get("/bookshelf", requireAuth, async (c) => {
    const query = parseQuery(c, bookshelfQuerySchema);
    const result = await listUserBookshelf(c.get("userId"), query);
    return c.json(bookshelfListResponseSchema.parse(result), 200);
  })
  .put("/bookshelf/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const input = await parseJsonBody(c, updateBookshelfInputSchema);
    const item = await upsertUserBookshelf(c.get("userId"), novelId, input);
    return c.json(bookshelfResponseSchema.parse({ item }), 200);
  })
  .delete("/bookshelf/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    await removeUserBookshelf(c.get("userId"), novelId);
    return c.json(deleteResponseSchema.parse({ success: true }), 200);
  })
  .get("/progress", requireAuth, async (c) => {
    const query = parseQuery(c, paginationQuerySchema);
    const result = await listUserReadingProgress(c.get("userId"), query);
    return c.json(readingProgressListResponseSchema.parse(result), 200);
  })
  .get("/progress/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const progress = await getUserReadingProgress(c.get("userId"), novelId);
    return c.json(readingProgressResponseSchema.parse({ progress }), 200);
  })
  .put("/progress/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const input = await parseJsonBody(c, updateReadingProgressInputSchema);
    const progress = await upsertUserReadingProgress(
      c.get("userId"),
      novelId,
      input,
    );
    return c.json(readingProgressResponseSchema.parse({ progress }), 200);
  })
  .delete("/progress/:novelId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    await removeUserReadingProgress(c.get("userId"), novelId);
    return c.json(deleteResponseSchema.parse({ success: true }), 200);
  });
