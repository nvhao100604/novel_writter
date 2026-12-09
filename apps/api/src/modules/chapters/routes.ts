import { Hono } from "hono";

export const chaptersRoutes = new Hono()
  .get("/", (c) => c.json({ items: [], message: "List chapters (skeleton)" }))
  .post("/", (c) => c.json({ message: "Create chapter (not implemented)" }, 501))
  .get("/:id", (c) =>
    c.json({ id: c.req.param("id"), message: "Get chapter (skeleton)" })
  )
  .patch("/:id", (c) =>
    c.json({ id: c.req.param("id"), message: "Update chapter (not implemented)" }, 501)
  )
  .delete("/:id", (c) =>
    c.json({ id: c.req.param("id"), message: "Delete chapter (not implemented)" }, 501)
  );
