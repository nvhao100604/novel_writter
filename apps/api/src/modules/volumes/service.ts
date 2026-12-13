import type {
  CreateVolumeInput,
  ReorderVolumesInput,
  UpdateVolumeInput,
  VolumeItem,
} from "@repo/contracts";
import {
  badRequestError,
  forbiddenError,
  notFoundError,
} from "../../infrastructure/http/errors.js";
import { appLogger } from "../../infrastructure/logger.js";
import { findNovelOwnershipById } from "../novels/repository.js";
import {
  createVolumeRecord,
  deleteVolumeRecord,
  findVolumeRecordById,
  getNextVolumeOrderIndex,
  listVolumeRecordsByNovelId,
  reorderVolumeRecords,
  updateVolumeRecord,
  type VolumeRecord,
} from "./repository.js";

function toVolumeItem(record: VolumeRecord): VolumeItem {
  return {
    id: record.id,
    novelId: record.novelId,
    title: record.title,
    coverUrl: record.coverUrl,
    orderIndex: record.orderIndex,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

async function assertNovelOwnership(
  novelId: string,
  userId: string,
  action: string,
): Promise<void> {
  const novel = await findNovelOwnershipById(novelId);
  if (!novel) {
    throw notFoundError("Novel not found");
  }

  if (novel.authorId !== userId) {
    appLogger.warn("Volume mutation denied: non-owner", {
      module: "volumes",
      action,
      userId,
      novelId,
    });
    throw forbiddenError("You do not have permission to modify volumes for this novel");
  }
}

export async function listVolumes(
  novelId: string,
  requesterUserId: string | null,
): Promise<VolumeItem[]> {
  const novel = await findNovelOwnershipById(novelId);
  if (!novel) {
    throw notFoundError("Novel not found");
  }

  if (novel.status === "draft" && novel.authorId !== requesterUserId) {
    throw notFoundError("Novel not found");
  }

  const records = await listVolumeRecordsByNovelId(novelId);
  return records.map(toVolumeItem);
}

export async function createVolume(
  novelId: string,
  userId: string,
  input: CreateVolumeInput,
): Promise<VolumeItem> {
  await assertNovelOwnership(novelId, userId, "create");

  const orderIndex =
    input.orderIndex !== undefined
      ? input.orderIndex
      : await getNextVolumeOrderIndex(novelId);

  const created = await createVolumeRecord({
    novelId,
    title: input.title,
    coverUrl: input.coverUrl ?? null,
    orderIndex,
  });

  appLogger.info("Volume created successfully", {
    module: "volumes",
    action: "create",
    userId,
    novelId,
    volumeId: created.id,
  });

  return toVolumeItem(created);
}

export async function updateVolume(
  novelId: string,
  volumeId: string,
  userId: string,
  input: UpdateVolumeInput,
): Promise<VolumeItem> {
  await assertNovelOwnership(novelId, userId, "update");

  const existing = await findVolumeRecordById(volumeId);
  if (!existing || existing.novelId !== novelId) {
    throw notFoundError("Volume not found");
  }

  const patch: { title?: string; coverUrl?: string | null; orderIndex?: number } = {};
  if (input.title !== undefined) patch.title = input.title;
  if (input.coverUrl !== undefined) patch.coverUrl = input.coverUrl;
  if (input.orderIndex !== undefined) patch.orderIndex = input.orderIndex;

  const updated = await updateVolumeRecord(volumeId, novelId, patch);
  if (!updated) {
    throw notFoundError("Volume not found");
  }

  appLogger.info("Volume updated successfully", {
    module: "volumes",
    action: "update",
    userId,
    novelId,
    volumeId,
  });

  return toVolumeItem(updated);
}

export async function reorderVolumes(
  novelId: string,
  userId: string,
  input: ReorderVolumesInput,
): Promise<VolumeItem[]> {
  await assertNovelOwnership(novelId, userId, "reorder");

  const uniqueIds = new Set(input.volumeIds);
  if (uniqueIds.size !== input.volumeIds.length) {
    throw badRequestError("Duplicate volume IDs are not allowed");
  }

  const existingVolumes = await listVolumeRecordsByNovelId(novelId);
  const existingIdSet = new Set(existingVolumes.map((v) => v.id));

  const invalidIds = input.volumeIds.filter((id) => !existingIdSet.has(id));
  if (invalidIds.length > 0) {
    throw badRequestError("One or more volume IDs do not belong to this novel", {
      invalidVolumeIds: invalidIds,
    });
  }

  const updated = await reorderVolumeRecords(novelId, input.volumeIds);

  appLogger.info("Volumes reordered successfully", {
    module: "volumes",
    action: "reorder",
    userId,
    novelId,
    count: input.volumeIds.length,
  });

  return updated.map(toVolumeItem);
}

export async function deleteVolume(
  novelId: string,
  volumeId: string,
  userId: string,
): Promise<void> {
  await assertNovelOwnership(novelId, userId, "delete");

  const existing = await findVolumeRecordById(volumeId);
  if (!existing || existing.novelId !== novelId) {
    throw notFoundError("Volume not found");
  }

  await deleteVolumeRecord(volumeId, novelId);

  appLogger.info("Volume deleted successfully", {
    module: "volumes",
    action: "delete",
    userId,
    novelId,
    volumeId,
  });
}
