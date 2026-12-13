"use client";

import type { ChapterItem, VolumeItem } from "@repo/contracts";
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  Check,
  Feather,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  useChapterMutations,
  useNovelVolumes,
  useStudioChapters,
  useVolumeMutations,
} from "@/hooks";
import { ApiClientError } from "@/lib/api-client";

function formatWordCount(count: number): string {
  return `${count.toLocaleString()} ${count === 1 ? "word" : "words"}`;
}

export function VolumesChaptersOrganizer({ novelId }: { novelId: string }) {
  const {
    data: volumesData,
    isLoading: volumesLoading,
    error: volumesError,
  } = useNovelVolumes(novelId);
  const {
    data: chaptersData,
    isLoading: chaptersLoading,
    error: chaptersError,
  } = useStudioChapters(novelId);

  const { createVolume, updateVolume, deleteVolume, reorderVolumes } =
    useVolumeMutations(novelId);
  const { createChapter, updateChapter, deleteChapter, reorderChapters } =
    useChapterMutations(novelId);

  // Volume creation & inline edit state
  const [newVolumeTitle, setNewVolumeTitle] = useState("");
  const [creatingVolume, setCreatingVolume] = useState(false);
  const [renamingVolumeId, setRenamingVolumeId] = useState<string | null>(null);
  const [renameVolumeTitle, setRenameVolumeTitle] = useState("");
  const [confirmDeleteVolumeId, setConfirmDeleteVolumeId] = useState<string | null>(null);

  // Chapter creation & delete state
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [newChapterVolumeId, setNewChapterVolumeId] = useState<string>("");
  const [creatingChapter, setCreatingChapter] = useState(false);
  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const volumes = volumesData?.items ?? [];
  const chapters = chaptersData?.items ?? [];

  function handleError(err: unknown, fallback: string) {
    setActionError(
      err instanceof ApiClientError ? `${err.message} (${err.status})` : fallback,
    );
  }

  async function handleCreateVolume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newVolumeTitle.trim();
    if (!trimmed) return;

    setCreatingVolume(true);
    setActionError(null);
    try {
      await createVolume({ title: trimmed });
      setNewVolumeTitle("");
    } catch (err) {
      handleError(err, "Unable to create volume.");
    } finally {
      setCreatingVolume(false);
    }
  }

  async function handleRenameVolume(volumeId: string) {
    const trimmed = renameVolumeTitle.trim();
    if (!trimmed) return;

    setBusyId(volumeId);
    setActionError(null);
    try {
      await updateVolume(volumeId, { title: trimmed });
      setRenamingVolumeId(null);
      setRenameVolumeTitle("");
    } catch (err) {
      handleError(err, "Unable to rename volume.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMoveVolume(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= volumes.length) return;

    const reorderedIds = volumes.map((v) => v.id);
    const current = reorderedIds[index];
    const target = reorderedIds[targetIndex];
    if (!current || !target) return;

    reorderedIds[index] = target;
    reorderedIds[targetIndex] = current;

    setBusyId(current);
    setActionError(null);
    try {
      await reorderVolumes({ volumeIds: reorderedIds });
    } catch (err) {
      handleError(err, "Unable to reorder volumes.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteVolume(volumeId: string) {
    setBusyId(volumeId);
    setActionError(null);
    try {
      await deleteVolume(volumeId);
      setConfirmDeleteVolumeId(null);
    } catch (err) {
      handleError(err, "Unable to delete volume.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateChapter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newChapterTitle.trim();
    if (!trimmed) return;

    setCreatingChapter(true);
    setActionError(null);
    try {
      await createChapter({
        title: trimmed,
        volumeId: newChapterVolumeId || null,
      });
      setNewChapterTitle("");
    } catch (err) {
      handleError(err, "Unable to create chapter.");
    } finally {
      setCreatingChapter(false);
    }
  }

  async function handleMoveChapterInGroup(
    groupChapters: ChapterItem[],
    indexInGroup: number,
    direction: -1 | 1,
  ) {
    const targetIndexInGroup = indexInGroup + direction;
    if (targetIndexInGroup < 0 || targetIndexInGroup >= groupChapters.length) return;

    const currentChapter = groupChapters[indexInGroup];
    const swapChapter = groupChapters[targetIndexInGroup];
    if (!currentChapter || !swapChapter) return;

    // Build full ordered chapterIds across the novel and swap the two entries.
    const allIds = chapters.map((c) => c.id);
    const idxA = allIds.indexOf(currentChapter.id);
    const idxB = allIds.indexOf(swapChapter.id);
    if (idxA === -1 || idxB === -1) return;

    allIds[idxA] = swapChapter.id;
    allIds[idxB] = currentChapter.id;

    setBusyId(currentChapter.id);
    setActionError(null);
    try {
      await reorderChapters({ chapterIds: allIds });
    } catch (err) {
      handleError(err, "Unable to reorder chapters.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAssignChapterVolume(chapterId: string, volumeId: string) {
    setBusyId(chapterId);
    setActionError(null);
    try {
      await updateChapter(chapterId, {
        volumeId: volumeId.length > 0 ? volumeId : null,
      });
    } catch (err) {
      handleError(err, "Unable to move chapter to selected volume.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteChapter(chapterId: string) {
    setBusyId(chapterId);
    setActionError(null);
    try {
      await deleteChapter(chapterId);
      setConfirmDeleteChapterId(null);
    } catch (err) {
      handleError(err, "Unable to delete chapter.");
    } finally {
      setBusyId(null);
    }
  }

  function renderChapterRow(
    chapter: ChapterItem,
    indexInGroup: number,
    groupChapters: ChapterItem[],
  ) {
    const isBusy = busyId === chapter.id;
    const isConfirming = confirmDeleteChapterId === chapter.id;

    return (
      <li
        key={chapter.id}
        className="flex flex-col gap-3 rounded-lg bg-[#EADEC4]/65 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-serif text-sm font-bold text-[#2A0800]">
              {chapter.title}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#2A0800]/8 px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#775144]">
              {chapter.status}
            </span>
          </div>
          <p className="font-sans text-xs text-[#775144]">
            {formatWordCount(chapter.wordCount)} ·{" "}
            <span className="font-mono text-[11px]">{chapter.slug}</span>
          </p>
        </div>

        {isConfirming ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#2A0800]">Delete chapter?</span>
            <button
              type="button"
              onClick={() => void handleDeleteChapter(chapter.id)}
              disabled={isBusy}
              className="rounded-md bg-[#2A0800] px-2.5 py-1 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#2A0800]/85 disabled:opacity-50"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteChapterId(null)}
              disabled={isBusy}
              className="rounded-md bg-[#2A0800]/8 px-2.5 py-1 text-xs font-medium text-[#775144] transition hover:bg-[#2A0800]/14"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {/* Reorder Up/Down */}
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                aria-label={`Move ${chapter.title} up`}
                disabled={isBusy || indexInGroup === 0}
                onClick={() =>
                  void handleMoveChapterInGroup(groupChapters, indexInGroup, -1)
                }
                className="rounded-md bg-[#2A0800]/8 p-1.5 text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800] disabled:opacity-35"
              >
                <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label={`Move ${chapter.title} down`}
                disabled={isBusy || indexInGroup === groupChapters.length - 1}
                onClick={() =>
                  void handleMoveChapterInGroup(groupChapters, indexInGroup, 1)
                }
                className="rounded-md bg-[#2A0800]/8 p-1.5 text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800] disabled:opacity-35"
              >
                <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Move to Volume selector */}
            <select
              aria-label={`Assign volume for ${chapter.title}`}
              value={chapter.volumeId ?? ""}
              disabled={isBusy}
              onChange={(e) =>
                void handleAssignChapterVolume(chapter.id, e.target.value)
              }
              className="rounded-md bg-[#F2E8D2] px-2.5 py-1.5 text-xs font-medium text-[#2A0800] focus:outline-none focus:ring-2 focus:ring-[#775144]/40 disabled:opacity-50"
            >
              <option value="">Unassigned</option>
              {volumes.map((vol) => (
                <option key={vol.id} value={vol.id}>
                  {vol.title}
                </option>
              ))}
            </select>

            {/* Open in Editor */}
            <Link
              href={`/studio/editor?novelId=${novelId}&chapterId=${chapter.id}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#775144] px-3 py-1.5 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35]"
            >
              <Feather aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Open in Editor</span>
            </Link>

            {/* Delete */}
            <button
              type="button"
              aria-label={`Delete ${chapter.title}`}
              disabled={isBusy}
              onClick={() => setConfirmDeleteChapterId(chapter.id)}
              className="rounded-md bg-[#2A0800]/6 p-1.5 text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800] disabled:opacity-40"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </li>
    );
  }

  function renderVolumeBlock(volume: VolumeItem, index: number) {
    const volumeChapters = chapters.filter((ch) => ch.volumeId === volume.id);
    const isRenaming = renamingVolumeId === volume.id;
    const isConfirmingDelete = confirmDeleteVolumeId === volume.id;
    const isBusy = busyId === volume.id;

    return (
      <div
        key={volume.id}
        className="aged-paper-card rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div
          aria-hidden="true"
          className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
        />

        {/* Volume Header */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#2A0800]/10 pb-3.5">
          {isRenaming ? (
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <input
                type="text"
                value={renameVolumeTitle}
                onChange={(e) => setRenameVolumeTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleRenameVolume(volume.id);
                  } else if (e.key === "Escape") {
                    setRenamingVolumeId(null);
                  }
                }}
                autoFocus
                className="min-w-[200px] flex-1 rounded-md bg-[#EADEC4] px-3 py-1.5 font-serif text-sm font-bold text-[#2A0800] focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
              />
              <button
                type="button"
                disabled={isBusy || !renameVolumeTitle.trim()}
                onClick={() => void handleRenameVolume(volume.id)}
                className="inline-flex items-center gap-1 rounded-md bg-[#775144] px-3 py-1.5 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35] disabled:opacity-50"
              >
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => setRenamingVolumeId(null)}
                className="inline-flex items-center gap-1 rounded-md bg-[#2A0800]/8 px-2.5 py-1.5 text-xs font-medium text-[#775144] transition hover:bg-[#2A0800]/14"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <BookMarked
                aria-hidden="true"
                className="h-4 w-4 text-[#775144]"
                strokeWidth={1.8}
              />
              <h3 className="font-serif text-lg font-bold text-[#2A0800]">
                {volume.title}
              </h3>
              <span className="rounded-full bg-[#2A0800]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#775144]">
                {volumeChapters.length}{" "}
                {volumeChapters.length === 1 ? "chapter" : "chapters"}
              </span>
            </div>
          )}

          {!isRenaming ? (
            isConfirmingDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#2A0800]">
                  Delete volume? Chapters will become unassigned.
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDeleteVolume(volume.id)}
                  className="rounded-md bg-[#2A0800] px-2.5 py-1 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#2A0800]/85 disabled:opacity-50"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteVolumeId(null)}
                  className="rounded-md bg-[#2A0800]/8 px-2.5 py-1 text-xs font-medium text-[#775144] transition hover:bg-[#2A0800]/14"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={`Move ${volume.title} up`}
                  disabled={isBusy || index === 0}
                  onClick={() => void handleMoveVolume(index, -1)}
                  className="rounded-md bg-[#2A0800]/8 p-1.5 text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800] disabled:opacity-35"
                >
                  <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${volume.title} down`}
                  disabled={isBusy || index === volumes.length - 1}
                  onClick={() => void handleMoveVolume(index, 1)}
                  className="rounded-md bg-[#2A0800]/8 p-1.5 text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800] disabled:opacity-35"
                >
                  <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setRenamingVolumeId(volume.id);
                    setRenameVolumeTitle(volume.title);
                  }}
                  className="rounded-md bg-[#2A0800]/8 px-2.5 py-1.5 text-xs font-semibold text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800]"
                >
                  Rename
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${volume.title}`}
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteVolumeId(volume.id)}
                  className="rounded-md bg-[#2A0800]/6 p-1.5 text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800]"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          ) : null}
        </div>

        {/* Chapters inside this volume */}
        <div className="relative">
          {volumeChapters.length === 0 ? (
            <p className="py-2 text-xs italic text-[#775144]">
              No chapters in this volume yet. Add a chapter below or move an existing one
              here.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {volumeChapters.map((ch, chIdx) =>
                renderChapterRow(ch, chIdx, volumeChapters),
              )}
            </ul>
          )}
        </div>
      </div>
    );
  }

  const unassignedChapters = chapters.filter((ch) => ch.volumeId === null);

  return (
    <div className="space-y-6">
      {/* Quick Creation Bar: Add Volume + Add Chapter */}
      <div className="grid gap-5 lg:grid-cols-2">
        <form
          onSubmit={handleCreateVolume}
          className="aged-paper-card rounded-xl p-5 space-y-3"
        >
          <div
            aria-hidden="true"
            className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
          />
          <div className="relative space-y-3">
            <div className="flex items-center gap-2">
              <BookMarked aria-hidden="true" className="h-4 w-4 text-[#775144]" />
              <h3 className="font-serif text-base font-bold text-[#2A0800]">
                Add Volume
              </h3>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={newVolumeTitle}
                onChange={(e) => setNewVolumeTitle(e.target.value)}
                placeholder="e.g., Volume I — The Harbor"
                className="min-w-0 flex-1 rounded-lg bg-[#EADEC4]/80 px-3.5 py-2 font-serif text-sm text-[#2A0800] placeholder:text-[#775144]/60 focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
              />
              <button
                type="submit"
                disabled={creatingVolume || !newVolumeTitle.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#775144] px-3.5 py-2 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35] disabled:opacity-50"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{creatingVolume ? "Adding..." : "Add Volume"}</span>
              </button>
            </div>
          </div>
        </form>

        <form
          onSubmit={handleCreateChapter}
          className="aged-paper-card rounded-xl p-5 space-y-3"
        >
          <div
            aria-hidden="true"
            className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
          />
          <div className="relative space-y-3">
            <div className="flex items-center gap-2">
              <Feather aria-hidden="true" className="h-4 w-4 text-[#775144]" />
              <h3 className="font-serif text-base font-bold text-[#2A0800]">
                Add Chapter
              </h3>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                required
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="e.g., Chapter 1 — Salt & Fog"
                className="min-w-0 flex-1 rounded-lg bg-[#EADEC4]/80 px-3.5 py-2 font-serif text-sm text-[#2A0800] placeholder:text-[#775144]/60 focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
              />
              <select
                aria-label="Volume for new chapter"
                value={newChapterVolumeId}
                onChange={(e) => setNewChapterVolumeId(e.target.value)}
                className="rounded-lg bg-[#EADEC4]/80 px-3 py-2 text-xs font-medium text-[#2A0800] focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
              >
                <option value="">Unassigned</option>
                {volumes.map((vol) => (
                  <option key={vol.id} value={vol.id}>
                    {vol.title}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={creatingChapter || !newChapterTitle.trim()}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-[#775144] px-3.5 py-2 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35] disabled:opacity-50"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{creatingChapter ? "Adding..." : "Add Chapter"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="aged-paper-card rounded-xl px-5 py-3 text-sm font-medium text-red-900"
        >
          {actionError}
        </div>
      ) : null}

      {/* Loading / Error / Volumes + Chapters */}
      {volumesLoading || chaptersLoading ? (
        <div className="aged-paper-card rounded-xl p-6 space-y-3">
          <div className="h-5 w-48 rounded bg-[#2A0800]/10" />
          <div className="h-12 w-full rounded bg-[#2A0800]/6" />
          <div className="h-12 w-full rounded bg-[#2A0800]/6" />
        </div>
      ) : volumesError || chaptersError ? (
        <div className="aged-paper-card rounded-xl p-6 text-sm text-red-900">
          Unable to load volumes or chapters for this novel.
        </div>
      ) : (
        <div className="space-y-5">
          {volumes.map((volume, idx) => renderVolumeBlock(volume, idx))}

          {/* Dedicated Unassigned Chapters section */}
          <div className="aged-paper-card rounded-xl p-5 sm:p-6 space-y-4">
            <div
              aria-hidden="true"
              className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
            />
            <div className="relative flex items-center gap-2.5 border-b border-[#2A0800]/10 pb-3.5">
              <Feather aria-hidden="true" className="h-4 w-4 text-[#775144]" />
              <h3 className="font-serif text-lg font-bold text-[#2A0800]">
                Unassigned Chapters
              </h3>
              <span className="rounded-full bg-[#2A0800]/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#775144]">
                {unassignedChapters.length}{" "}
                {unassignedChapters.length === 1 ? "chapter" : "chapters"}
              </span>
            </div>

            <div className="relative">
              {unassignedChapters.length === 0 ? (
                <p className="py-2 text-xs italic text-[#775144]">
                  No unassigned chapters. Standalone chapters or chapters from deleted
                  volumes appear here.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {unassignedChapters.map((ch, chIdx) =>
                    renderChapterRow(ch, chIdx, unassignedChapters),
                  )}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
