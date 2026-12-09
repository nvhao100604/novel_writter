import { Hono } from "hono";

export const volumesRoutes = new Hono()
  .get("/", (c) => c.json({ items: [], message: "List volumes (skeleton)" }))
  .post("/", (c) => c.json({ message: "Create volume (not implemented)" }, 501))
  .patch("/:id", (c) =>
    c.json({ id: c.req.param("id"), message: "Update volume (not implemented)" }, 501)
  )
  .delete("/:id", (c) =>
    c.json({ id: c.req.param("id"), message: "Delete volume (not implemented)" }, 501)
  );
