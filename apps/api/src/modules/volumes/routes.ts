import {
  createVolumeInputSchema,
  deleteResponseSchema,
  reorderVolumesInputSchema,
  updateVolumeInputSchema,
  volumeListResponseSchema,
  volumeResponseSchema,
} from "@repo/contracts";
import { Hono } from "hono";
import {
  parseJsonBody,
  parseUuidParam,
} from "../../infrastructure/http/validation.js";
import { optionalAuth, requireAuth } from "../auth/middleware.js";
import {
  createVolume,
  deleteVolume,
  listVolumes,
  reorderVolumes,
  updateVolume,
} from "./service.js";

export const volumesRoutes = new Hono()
  .get("/", optionalAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const items = await listVolumes(novelId, c.get("userId"));
    return c.json(volumeListResponseSchema.parse({ items }), 200);
  })
  .post("/", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const input = await parseJsonBody(c, createVolumeInputSchema);
    const volume = await createVolume(novelId, c.get("userId"), input);
    return c.json(volumeResponseSchema.parse({ volume }), 201);
  })
  .put("/reorder", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const input = await parseJsonBody(c, reorderVolumesInputSchema);
    const items = await reorderVolumes(novelId, c.get("userId"), input);
    return c.json(volumeListResponseSchema.parse({ items }), 200);
  })
  .patch("/:volumeId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const volumeId = parseUuidParam(c, "volumeId");
    const input = await parseJsonBody(c, updateVolumeInputSchema);
    const volume = await updateVolume(novelId, volumeId, c.get("userId"), input);
    return c.json(volumeResponseSchema.parse({ volume }), 200);
  })
  .delete("/:volumeId", requireAuth, async (c) => {
    const novelId = parseUuidParam(c, "novelId");
    const volumeId = parseUuidParam(c, "volumeId");
    await deleteVolume(novelId, volumeId, c.get("userId"));
    return c.json(deleteResponseSchema.parse({ success: true }), 200);
  });
