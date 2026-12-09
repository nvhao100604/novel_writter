import { Hono } from "hono";

export const readerRoutes = new Hono()
  .get("/:novelSlug/:chapterSlug", (c) =>
    c.json({
      novelSlug: c.req.param("novelSlug"),
      chapterSlug: c.req.param("chapterSlug"),
      message: "Read chapter content (skeleton)",
    })
  )
  .put("/progress", (c) =>
    c.json({ message: "Update reading progress (not implemented)" }, 501)
  );
