import { Hono } from "hono";

export const authRoutes = new Hono()
  .post("/register", (c) => c.json({ message: "Auth register endpoint (not implemented)" }, 501))
  .post("/login", (c) => c.json({ message: "Auth login endpoint (not implemented)" }, 501))
  .post("/logout", (c) => c.json({ message: "Auth logout endpoint (not implemented)" }, 501))
  .get("/me", (c) => c.json({ message: "Auth current user endpoint (not implemented)" }, 501));
