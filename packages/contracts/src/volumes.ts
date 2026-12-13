import { z } from "zod";
import { uuidSchema } from "./common.js";

export const createVolumeInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  coverUrl: z.string().url("Invalid cover URL").max(2048).nullable().optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export const updateVolumeInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200).optional(),
  coverUrl: z.string().url("Invalid cover URL").max(2048).nullable().optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export const reorderVolumesInputSchema = z.object({
  volumeIds: z.array(uuidSchema).min(1, "Must provide at least one volume ID"),
});

export const volumeItemSchema = z.object({
  id: uuidSchema,
  novelId: uuidSchema,
  title: z.string(),
  coverUrl: z.string().nullable(),
  orderIndex: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const volumeListResponseSchema = z.object({
  items: z.array(volumeItemSchema),
});

export const volumeResponseSchema = z.object({
  volume: volumeItemSchema,
});

export type CreateVolumeInput = z.infer<typeof createVolumeInputSchema>;
export type UpdateVolumeInput = z.infer<typeof updateVolumeInputSchema>;
export type ReorderVolumesInput = z.infer<typeof reorderVolumesInputSchema>;
export type VolumeItem = z.infer<typeof volumeItemSchema>;
export type VolumeListResponse = z.infer<typeof volumeListResponseSchema>;
export type VolumeResponse = z.infer<typeof volumeResponseSchema>;
