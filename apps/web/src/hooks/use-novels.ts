"use client";

import type {
  CreateNovelInput,
  DeleteResponse,
  NovelDetailResponse,
  NovelListResponse,
  NovelResponse,
  UpdateNovelInput,
} from "@repo/contracts";
import { useCallback } from "react";
import useSWR, { useSWRConfig } from "swr";
import { useAuth } from "@/components/auth/auth-provider";
import { swrKeyMatchers, swrKeys } from "@/lib/swr-keys";
import {
  novelsService,
  type PublicNovelsQueryParams,
  type StudioNovelsQueryParams,
} from "@/services";

export function usePublicNovels(query?: PublicNovelsQueryParams) {
  return useSWR<NovelListResponse>(swrKeys.publicNovelsList(query), () =>
    novelsService.listPublicNovels(query),
  );
}

export function usePublicNovel(slug: string | null | undefined) {
  const { status } = useAuth();
  const key = slug && status !== "loading" ? swrKeys.publicNovelDetail(slug) : null;

  return useSWR<NovelDetailResponse>(key, () =>
    novelsService.getPublicNovel(slug!),
  );
}

export function useStudioNovels(query?: StudioNovelsQueryParams) {
  const { isAuthenticated, status } = useAuth();
  const key =
    isAuthenticated && status !== "loading"
      ? swrKeys.studioNovelsList(query)
      : null;

  return useSWR<NovelListResponse>(key, () =>
    novelsService.listStudioNovels(query),
  );
}

export function useStudioNovel(novelId: string | null | undefined) {
  const { isAuthenticated, status } = useAuth();
  const key =
    isAuthenticated && status !== "loading" && novelId
      ? swrKeys.studioNovelDetail(novelId)
      : null;

  return useSWR<NovelDetailResponse>(key, () =>
    novelsService.getStudioNovel(novelId!),
  );
}

export function useNovelMutations() {
  const { mutate } = useSWRConfig();

  const createNovel = useCallback(
    async (input: CreateNovelInput): Promise<NovelResponse> => {
      const result = await novelsService.createNovel(input);
      await Promise.all([
        mutate(swrKeyMatchers.isStudioNovelsList),
        result.novel.status !== "draft"
          ? mutate(swrKeyMatchers.isPublicNovelsList)
          : Promise.resolve(),
      ]);
      return result;
    },
    [mutate],
  );

  const updateNovel = useCallback(
    async (novelId: string, input: UpdateNovelInput): Promise<NovelResponse> => {
      const result = await novelsService.updateNovel(novelId, input);
      await Promise.all([
        mutate(swrKeyMatchers.isStudioNovelsList),
        mutate(swrKeys.studioNovelDetail(novelId)),
        mutate(swrKeyMatchers.isPublicNovelsList),
        mutate(swrKeyMatchers.isPublicNovelDetail),
      ]);
      return result;
    },
    [mutate],
  );

  const deleteNovel = useCallback(
    async (novelId: string, slug?: string): Promise<DeleteResponse> => {
      const result = await novelsService.deleteNovel(novelId);
      await Promise.all([
        mutate(swrKeyMatchers.isStudioNovelsList),
        mutate(swrKeys.studioNovelDetail(novelId), undefined, {
          revalidate: false,
        }),
        mutate(swrKeyMatchers.isPublicNovelsList),
        slug
          ? mutate(swrKeys.publicNovelDetail(slug), undefined, {
              revalidate: false,
            })
          : mutate(swrKeyMatchers.isPublicNovelDetail),
      ]);
      return result;
    },
    [mutate],
  );

  return {
    createNovel,
    updateNovel,
    deleteNovel,
  };
}
