import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import type { ApiErrorResponse } from "@repo/contracts";
import { checkDbHealth } from "./infrastructure/db/index.js";
import { authRoutes } from "./modules/auth/routes.js";
import { chaptersRoutes } from "./modules/chapters/routes.js";
import { libraryRoutes } from "./modules/library/routes.js";
import { novelsRoutes } from "./modules/novels/routes.js";
import { readerRoutes } from "./modules/reader/routes.js";
import { volumesRoutes } from "./modules/volumes/routes.js";

export function createApp() {
  const app = new Hono();

  app.use("*", logger());
  app.use(
    "*",
    cors({
      origin: process.env.CORS_ORIGIN ?? "*",
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization"],
      credentials: true,
    })
  );

  app.get("/health", async (c) => {
    try {
      const dbHealth = await checkDbHealth();
      return c.json({
        status: "ok",
        service: "@repo/api",
        database: dbHealth,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return c.json(
        {
          status: "degraded",
          service: "@repo/api",
          database: {
            connected: false,
            error: err instanceof Error ? err.message : "Database connection failed",
          },
          timestamp: new Date().toISOString(),
        },
        503
      );
    }
  });

  app.route("/api/auth", authRoutes);
  app.route("/api/novels", novelsRoutes);
  app.route("/api/volumes", volumesRoutes);
  app.route("/api/chapters", chaptersRoutes);
  app.route("/api/reader", readerRoutes);
  app.route("/api/library", libraryRoutes);

  app.notFound((c) => {
    const body: ApiErrorResponse = {
      error: {
        code: "NOT_FOUND",
        message: `Route ${c.req.method} ${c.req.path} not found`,
      },
    };
    return c.json(body, 404);
  });

  app.onError((err, c) => {
    console.error("[API Error]", err);
    const body: ApiErrorResponse = {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: err.message || "Unexpected server error",
      },
    };
    return c.json(body, 500);
  });

  return app;
}

export const app = createApp();
export type AppType = typeof app;
