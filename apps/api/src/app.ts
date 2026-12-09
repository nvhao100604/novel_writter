import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import type { ApiErrorResponse } from "@repo/contracts";
import { getCorsOrigins } from "./infrastructure/config.js";
import { checkDbHealth } from "./infrastructure/db/index.js";
import { AppError } from "./infrastructure/http/errors.js";
import { appLogger } from "./infrastructure/logger.js";
import { authRoutes } from "./modules/auth/routes.js";
import {
  publicChaptersRoutes,
  studioChaptersRoutes,
} from "./modules/chapters/routes.js";
import { libraryRoutes } from "./modules/library/routes.js";
import { novelsRoutes, studioNovelsRoutes } from "./modules/novels/routes.js";
import { readerRoutes } from "./modules/reader/routes.js";
import { volumesRoutes } from "./modules/volumes/routes.js";

export function createApp() {
  const app = new Hono();

  app.use("*", logger());
  app.use(
    "*",
    cors({
      origin: (origin) => {
        if (!origin) {
          return undefined;
        }
        const allowedOrigins = getCorsOrigins();
        return allowedOrigins.includes(origin) ? origin : undefined;
      },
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
  app.route("/api/studio/novels/:novelId/chapters", studioChaptersRoutes);
  app.route("/api/studio/novels", studioNovelsRoutes);
  app.route("/api/novels/:novelId/volumes", volumesRoutes);
  app.route("/api/novels/:novelSlug/chapters", publicChaptersRoutes);
  app.route("/api/novels", novelsRoutes);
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
    if (err instanceof AppError) {
      const body: ApiErrorResponse = {
        error: {
          code: err.code,
          message: err.message,
          ...(err.details !== undefined ? { details: err.details } : {}),
        },
      };
      return c.json(body, err.status);
    }

    appLogger.error("Unhandled API error", {
      module: "http",
      action: "onError",
      method: c.req.method,
      path: c.req.path,
      errorName: err instanceof Error ? err.name : "UnknownError",
    });

    const body: ApiErrorResponse = {
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Unexpected server error",
      },
    };
    return c.json(body, 500);
  });

  return app;
}

export const app = createApp();
export type AppType = typeof app;
