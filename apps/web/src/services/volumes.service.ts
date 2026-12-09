import {
  createVolumeInputSchema,
  deleteResponseSchema,
  reorderVolumesInputSchema,
  updateVolumeInputSchema,
  volumeListResponseSchema,
  volumeResponseSchema,
  type CreateVolumeInput,
  type DeleteResponse,
  type ReorderVolumesInput,
  type UpdateVolumeInput,
  type VolumeListResponse,
  type VolumeResponse,
} from "@repo/contracts";
import { apiRequest } from "@/lib/api-client";

export const volumesService = {
  async listVolumes(novelId: string): Promise<VolumeListResponse> {
    return apiRequest(`/api/novels/${encodeURIComponent(novelId)}/volumes`, {
      method: "GET",
      responseSchema: volumeListResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async createVolume(
    novelId: string,
    input: CreateVolumeInput,
  ): Promise<VolumeResponse> {
    const validated = createVolumeInputSchema.parse(input);
    return apiRequest(`/api/novels/${encodeURIComponent(novelId)}/volumes`, {
      method: "POST",
      body: validated,
      responseSchema: volumeResponseSchema,
      retryOnUnauthorized: true,
    });
  },

  async updateVolume(
    novelId: string,
    volumeId: string,
    input: UpdateVolumeInput,
  ): Promise<VolumeResponse> {
    const validated = updateVolumeInputSchema.parse(input);
    return apiRequest(
      `/api/novels/${encodeURIComponent(novelId)}/volumes/${encodeURIComponent(volumeId)}`,
      {
        method: "PATCH",
        body: validated,
        responseSchema: volumeResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async reorderVolumes(
    novelId: string,
    input: ReorderVolumesInput,
  ): Promise<VolumeListResponse> {
    const validated = reorderVolumesInputSchema.parse(input);
    return apiRequest(
      `/api/novels/${encodeURIComponent(novelId)}/volumes/reorder`,
      {
        method: "PUT",
        body: validated,
        responseSchema: volumeListResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },

  async deleteVolume(
    novelId: string,
    volumeId: string,
  ): Promise<DeleteResponse> {
    return apiRequest(
      `/api/novels/${encodeURIComponent(novelId)}/volumes/${encodeURIComponent(volumeId)}`,
      {
        method: "DELETE",
        responseSchema: deleteResponseSchema,
        retryOnUnauthorized: true,
      },
    );
  },
};
