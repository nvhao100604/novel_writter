import { Hono } from "hono";

export const libraryRoutes = new Hono()
  .get("/bookshelf", (c) => c.json({ items: [], message: "Get user bookshelf (skeleton)" }))
  .post("/bookshelf", (c) =>
    c.json({ message: "Add or update bookshelf item (not implemented)" }, 501)
  )
  .delete("/bookshelf/:novelId", (c) =>
    c.json(
      { novelId: c.req.param("novelId"), message: "Remove bookshelf item (not implemented)" },
      501
    )
  )
  .get("/history", (c) => c.json({ items: [], message: "Get reading history (skeleton)" }));
