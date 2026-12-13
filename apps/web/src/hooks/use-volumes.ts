"use client";

import type {
  CreateVolumeInput,
  DeleteResponse,
  ReorderVolumesInput,
  UpdateVolumeInput,
  VolumeListResponse,
  VolumeResponse,
} from "@repo/contracts";
import { useCallback } from "react";
import useSWR, { useSWRConfig } from "swr";
import { useAuth } from "@/components/auth/auth-provider";
import { swrKeyMatchers, swrKeys } from "@/lib/swr-keys";
import { volumesService } from "@/services";

export function useNovelVolumes(novelId: string | null | undefined) {
  const { status } = useAuth();
  const key = novelId && status !== "loading" ? swrKeys.novelVolumes(novelId) : null;

  return useSWR<VolumeListResponse>(key, () =>
    volumesService.listVolumes(novelId!),
  );
}

export function useVolumeMutations(novelId: string) {
  const { mutate } = useSWRConfig();

  const revalidateDerivedNovelCaches = useCallback(() => {
    void mutate(swrKeys.studioNovelDetail(novelId));
    void mutate(swrKeyMatchers.isStudioNovelsList);
    void mutate(swrKeyMatchers.isPublicNovelsList);
    void mutate((key) => swrKeyMatchers.isPublicNovelDetail(key));
  }, [mutate, novelId]);

  const createVolume = useCallback(
    async (input: CreateVolumeInput): Promise<VolumeResponse> => {
      const result = await volumesService.createVolume(novelId, input);
      await mutate(swrKeys.novelVolumes(novelId));
      revalidateDerivedNovelCaches();
      return result;
    },
    [mutate, novelId, revalidateDerivedNovelCaches],
  );

  const updateVolume = useCallback(
    async (
      volumeId: string,
      input: UpdateVolumeInput,
    ): Promise<VolumeResponse> => {
      const result = await volumesService.updateVolume(novelId, volumeId, input);
      await mutate(swrKeys.novelVolumes(novelId));
      revalidateDerivedNovelCaches();
      return result;
    },
    [mutate, novelId, revalidateDerivedNovelCaches],
  );

  const deleteVolume = useCallback(
    async (volumeId: string): Promise<DeleteResponse> => {
      const result = await volumesService.deleteVolume(novelId, volumeId);
      await Promise.all([
        mutate(swrKeys.novelVolumes(novelId)),
        // Deleting a volume sets chapters.volumeId = null, so refresh studio chapters.
        mutate(swrKeys.studioChaptersList(novelId)),
      ]);
      revalidateDerivedNovelCaches();
      return result;
    },
    [mutate, novelId, revalidateDerivedNovelCaches],
  );

  const reorderVolumes = useCallback(
    async (input: ReorderVolumesInput): Promise<VolumeListResponse | undefined> => {
      const key = swrKeys.novelVolumes(novelId);
      const updated = await mutate<VolumeListResponse>(
        key,
        () => volumesService.reorderVolumes(novelId, input),
        {
          optimisticData: (current) => {
            if (!current) {
              return { items: [] };
            }
            const byId = new Map(current.items.map((vol) => [vol.id, vol]));
            const reordered = input.volumeIds
              .map((id, index) => {
                const vol = byId.get(id);
                return vol ? { ...vol, orderIndex: index } : null;
              })
              .filter((vol): vol is NonNullable<typeof vol> => vol !== null);

            const includedIds = new Set(reordered.map((v) => v.id));
            const remaining = current.items.filter((v) => !includedIds.has(v.id));

            return { items: [...reordered, ...remaining] };
          },
          rollbackOnError: true,
          populateCache: true,
          revalidate: false,
        },
      );

      // Revalidate studio chapters and derived novel cover caches without blocking volume reorder UI.
      void mutate(swrKeys.studioChaptersList(novelId));
      revalidateDerivedNovelCaches();
      return updated;
    },
    [mutate, novelId, revalidateDerivedNovelCaches],
  );

  return {
    createVolume,
    updateVolume,
    deleteVolume,
    reorderVolumes,
  };
}
