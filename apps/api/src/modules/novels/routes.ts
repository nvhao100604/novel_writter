import { desc } from "drizzle-orm";
import { Hono } from "hono";
import { getDb, schema } from "../../infrastructure/db/index.js";

export const novelsRoutes = new Hono()
  .get("/", async (c) => {
    const db = getDb();
    const items = await db
      .select({
        id: schema.novels.id,
        authorId: schema.novels.authorId,
        title: schema.novels.title,
        slug: schema.novels.slug,
        synopsis: schema.novels.synopsis,
        coverUrl: schema.novels.coverUrl,
        status: schema.novels.status,
        createdAt: schema.novels.createdAt,
        updatedAt: schema.novels.updatedAt,
      })
      .from(schema.novels)
      .orderBy(desc(schema.novels.createdAt))
      .limit(20);

    return c.json({ items });
  })
  .post("/", (c) => c.json({ message: "Create novel (not implemented)" }, 501))
  .get("/:slug", (c) =>
    c.json({ slug: c.req.param("slug"), message: "Get novel detail (skeleton)" })
  )
  .patch("/:id", (c) =>
    c.json({ id: c.req.param("id"), message: "Update novel (not implemented)" }, 501)
  )
  .delete("/:id", (c) =>
    c.json({ id: c.req.param("id"), message: "Delete novel (not implemented)" }, 501)
  );
