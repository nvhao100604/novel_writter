import { z } from "zod";
import { uuidSchema } from "./common.js";

export const createVolumeInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  orderIndex: z.number().int().min(0).default(0),
});

export const updateVolumeInputSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export const reorderVolumesInputSchema = z.object({
  volumeIds: z.array(uuidSchema).min(1, "Must provide at least one volume ID"),
});

export const volumeItemSchema = z.object({
  id: uuidSchema,
  novelId: uuidSchema,
  title: z.string(),
  orderIndex: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type CreateVolumeInput = z.infer<typeof createVolumeInputSchema>;
export type UpdateVolumeInput = z.infer<typeof updateVolumeInputSchema>;
export type ReorderVolumesInput = z.infer<typeof reorderVolumesInputSchema>;
export type VolumeItem = z.infer<typeof volumeItemSchema>;