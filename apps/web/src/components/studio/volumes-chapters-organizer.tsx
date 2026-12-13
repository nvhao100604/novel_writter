"use client";

import type { ChapterItem, VolumeItem } from "@repo/contracts";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  Feather,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  useChapterMutations,
  useNovelVolumes,
  useStudioChapters,
  useVolumeMutations,
} from "@/hooks";
import { ApiClientError } from "@/lib/api-client";

const ROMAN_NUMERALS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

const MATTE_SPINE_COLORS = [
  "#6B4C41", // Matte Bark Brown
  "#2B4C38", // Matte Deep Forest
  "#8C4234", // Matte Oxblood Clay
  "#4E372D", // Matte Espresso Linen
];

function toRoman(index: number): string {
  return ROMAN_NUMERALS[index] ?? String(index + 1);
}

function formatViDate(iso: string): string {
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function VolumesChaptersOrganizer({
  novelId,
  novelTitle,
}: {
  novelId: string;
  novelTitle: string;
}) {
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

  const volumes = volumesData?.items ?? [];
  const chapters = chaptersData?.items ?? [];

  const [selectedVolumeId, setSelectedVolumeId] = useState<string | null>(null);
  const hasAutoSelectedRef = useRef(false);

  // Add volume inline popover on bookshelf
  const [addingVolume, setAddingVolume] = useState(false);
  const [newVolumeTitle, setNewVolumeTitle] = useState("");
  const [creatingVolume, setCreatingVolume] = useState(false);

  // Inline volume rename & delete on Left Page
  const [renamingVolumeId, setRenamingVolumeId] = useState<string | null>(null);
  const [renameVolumeTitle, setRenameVolumeTitle] = useState("");
  const [confirmDeleteVolumeId, setConfirmDeleteVolumeId] = useState<string | null>(null);

  // Inline chapter creation (Right Page TOC)
  const [newTocChapterTitle, setNewTocChapterTitle] = useState("");
  const [creatingTocChapter, setCreatingTocChapter] = useState(false);

  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Open the first volume automatically once on initial load; if the currently
  // open volume gets deleted, close the spread cleanly.
  useEffect(() => {
    if (volumes.length === 0) {
      setSelectedVolumeId(null);
      return;
    }
    if (!hasAutoSelectedRef.current) {
      hasAutoSelectedRef.current = true;
      setSelectedVolumeId(volumes[0]?.id ?? null);
      return;
    }
    if (selectedVolumeId && !volumes.some((v) => v.id === selectedVolumeId)) {
      setSelectedVolumeId(null);
    }
  }, [volumes, selectedVolumeId]);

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
      const result = await createVolume({ title: trimmed });
      setNewVolumeTitle("");
      setAddingVolume(false);
      setSelectedVolumeId(result.volume.id);
    } catch (err) {
      handleError(err, "Không thể tạo tập mới.");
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
      handleError(err, "Không thể đổi tên tập.");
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
      handleError(err, "Không thể sắp xếp lại thứ tự tập.");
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
      if (selectedVolumeId === volumeId) {
        setSelectedVolumeId(null);
      }
    } catch (err) {
      handleError(err, "Không thể xóa tập.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateTocChapter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newTocChapterTitle.trim();
    if (!trimmed || !selectedVolumeId) return;

    setCreatingTocChapter(true);
    setActionError(null);
    try {
      await createChapter({
        title: trimmed,
        volumeId: selectedVolumeId,
      });
      setNewTocChapterTitle("");
    } catch (err) {
      handleError(err, "Không thể tạo chương mới.");
    } finally {
      setCreatingTocChapter(false);
    }
  }

  async function handleMoveChapterInGroup(
    groupChapters: ChapterItem[],
    indexInGroup: number,
    direction: -1 | 1,
  ) {
    const targetIndex = indexInGroup + direction;
    if (targetIndex < 0 || targetIndex >= groupChapters.length) return;

    const currentChapter = groupChapters[indexInGroup];
    const swapChapter = groupChapters[targetIndex];
    if (!currentChapter || !swapChapter) return;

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
      handleError(err, "Không thể sắp xếp lại thứ tự chương.");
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
      handleError(err, "Không thể chuyển chương sang tập đã chọn.");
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
      handleError(err, "Không thể xóa chương.");
    } finally {
      setBusyId(null);
    }
  }

  function renderTocRow(
    chapter: ChapterItem,
    indexInGroup: number,
    groupChapters: ChapterItem[],
    isAppendix: boolean,
  ) {
    const isBusy = busyId === chapter.id;
    const isConfirming = confirmDeleteChapterId === chapter.id;

    return (
      <li key={chapter.id} className="group py-2.5">
        {isConfirming ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#EADEC4]/80 px-3 py-2">
            <span className="font-sans text-xs font-medium text-[#2A0800]">
              Xóa chương &ldquo;{chapter.title}&rdquo;?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDeleteChapter(chapter.id)}
                className="cursor-pointer rounded-md bg-[#9E2A2B] px-2.5 py-1 text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[#7f2021] disabled:opacity-50"
              >
                Xác nhận
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDeleteChapterId(null)}
                className="rounded-md bg-[#2A0800]/8 px-2.5 py-1 text-xs font-medium text-[#775144] transition hover:bg-[#2A0800]/14"
              >
                Hủy
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline">
            {/* Left: Chapter index & Serif title */}
            <div className="flex min-w-0 items-baseline gap-2">
              <span className="shrink-0 font-serif text-xs font-semibold text-[#775144]">
                {String(indexInGroup + 1).padStart(2, "0")}.
              </span>
              <Link
                href={`/studio/editor?novelId=${novelId}&chapterId=${chapter.id}`}
                className="truncate font-serif text-sm font-semibold text-[#2A0800] transition hover:text-[#775144]"
              >
                {chapter.title}
              </Link>
            </div>

            {/* Middle: Classic printed-book dotted leader */}
            <span
              aria-hidden="true"
              className="mx-3 hidden flex-1 border-b border-dotted border-[#775144]/40 sm:block"
            />

            {/* Right: Status pill, word count, subtle controls, Write action */}
            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
              <span className="inline-flex items-center rounded-full bg-[#2A0800]/8 px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#775144]">
                {chapter.status === "published" ? "Đã xuất bản" : "Bản nháp"}
              </span>

              <span className="font-sans text-[11px] text-[#775144]">
                {chapter.wordCount.toLocaleString()} từ
              </span>

              {isAppendix && volumes.length > 0 ? (
                <select
                  aria-label={`Đưa chương ${chapter.title} vào tập`}
                  value=""
                  disabled={isBusy}
                  onChange={(e) => {
                    if (e.target.value) {
                      void handleAssignChapterVolume(chapter.id, e.target.value);
                    }
                  }}
                  className="rounded-md bg-[#EADEC4] px-2 py-1 font-sans text-[11px] font-medium text-[#2A0800] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
                >
                  <option value="">Đưa vào tập...</option>
                  {volumes.map((vol, vIdx) => (
                    <option key={vol.id} value={vol.id}>
                      Tập {toRoman(vIdx)}: {vol.title}
                    </option>
                  ))}
                </select>
              ) : null}

              <div className="inline-flex items-center gap-0.5 opacity-75 transition group-hover:opacity-100">
                <button
                  type="button"
                  aria-label={`Đưa ${chapter.title} lên`}
                  disabled={isBusy || indexInGroup === 0}
                  onClick={() =>
                    void handleMoveChapterInGroup(groupChapters, indexInGroup, -1)
                  }
                  className="rounded p-1 text-[#775144] transition hover:bg-[#2A0800]/8 hover:text-[#2A0800] disabled:opacity-30"
                >
                  <ArrowUp aria-hidden="true" className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Đưa ${chapter.title} xuống`}
                  disabled={isBusy || indexInGroup === groupChapters.length - 1}
                  onClick={() =>
                    void handleMoveChapterInGroup(groupChapters, indexInGroup, 1)
                  }
                  className="rounded p-1 text-[#775144] transition hover:bg-[#2A0800]/8 hover:text-[#2A0800] disabled:opacity-30"
                >
                  <ArrowDown aria-hidden="true" className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Xóa ${chapter.title}`}
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteChapterId(chapter.id)}
                  className="cursor-pointer rounded p-1 text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B] hover:text-[#FBF8F1] disabled:opacity-30"
                >
                  <Trash2 aria-hidden="true" className="h-3 w-3" />
                </button>
              </div>

              <Link
                href={`/studio/editor?novelId=${novelId}&chapterId=${chapter.id}`}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#A24936] px-2.5 py-1 font-sans text-xs font-semibold text-[#F2E8D2] shadow-xs transition-colors hover:bg-[#873A2A]"
              >
                <Feather aria-hidden="true" className="h-3 w-3" />
                <span>Viết</span>
              </Link>
            </div>
          </div>
        )}
      </li>
    );
  }

  if (volumesLoading || chaptersLoading) {
    return (
      <div className="space-y-6">
        <div className="wood-bookshelf w-full">
          <div className="bookshelf-row">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[224px] w-[74px] shrink-0 rounded-[3px] bg-[#6B4C41]/40"
              />
            ))}
          </div>
        </div>
        <div className="aged-paper-card rounded-xl p-8 space-y-3">
          <div className="h-6 w-56 rounded bg-[#2A0800]/10" />
          <div className="h-4 w-full rounded bg-[#2A0800]/6" />
          <div className="h-4 w-5/6 rounded bg-[#2A0800]/6" />
        </div>
      </div>
    );
  }

  if (volumesError || chaptersError) {
    return (
      <div className="aged-paper-card rounded-xl p-6 text-sm font-medium text-red-900">
        Không thể tải danh sách tập và chương của tác phẩm này.
      </div>
    );
  }

  const activeVolume: VolumeItem | null =
    volumes.find((v) => v.id === selectedVolumeId) ?? null;
  const activeVolumeIndex = activeVolume
    ? volumes.findIndex((v) => v.id === activeVolume.id)
    : -1;
  const activeVolumeChapters = activeVolume
    ? chapters.filter((ch) => ch.volumeId === activeVolume.id)
    : [];
  const activeVolumeWords = activeVolumeChapters.reduce(
    (sum, ch) => sum + ch.wordCount,
    0,
  );
  const unassignedChapters = chapters.filter((ch) => ch.volumeId === null);
  const allUnassignedAreDrafts =
    unassignedChapters.length > 0 &&
    unassignedChapters.every((ch) => ch.status === "draft");

  return (
    <div className="space-y-8">
      {actionError ? (
        <div
          role="alert"
          className="aged-paper-card rounded-xl px-5 py-3 text-sm font-medium text-red-900"
        >
          {actionError}
        </div>
      ) : null}

      {/* 1. Open Wall-Mounted Floating Walnut Shelf with Borderless Archival Nameplate */}
      <div className="space-y-4 pt-2">
        {/* Centered borderless matte nameplate above the standing books */}
        <div className="flex justify-center">
          <div className="shelf-nameplate">
            <span aria-hidden="true" className="shelf-nameplate-rivet top-2 left-2" />
            <span aria-hidden="true" className="shelf-nameplate-rivet top-2 right-2" />
            <span aria-hidden="true" className="shelf-nameplate-rivet bottom-2 left-2" />
            <span aria-hidden="true" className="shelf-nameplate-rivet bottom-2 right-2" />

            <svg
              aria-hidden="true"
              viewBox="0 0 24 12"
              fill="none"
              className="h-3 w-5 shrink-0 text-[#775144]/75"
            >
              <path
                d="M1 6h14M15 6c2.5 0 4-3 6-3s2 1.5 1 2.5-2.5.5-2.5.5M15 6c2.5 0 4 3 6 3s2-1.5 1-2.5-2.5-.5-2.5-.5"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <span className="truncate font-serif text-lg font-bold tracking-wide text-[#2A0800] sm:text-xl">
              {novelTitle}
            </span>

            <svg
              aria-hidden="true"
              viewBox="0 0 24 12"
              fill="none"
              className="h-3 w-5 shrink-0 scale-x-[-1] text-[#775144]/75"
            >
              <path
                d="M1 6h14M15 6c2.5 0 4-3 6-3s2 1.5 1 2.5-2.5.5-2.5.5M15 6c2.5 0 4 3 6 3s2-1.5 1-2.5-2.5-.5-2.5-.5"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <div className="wood-bookshelf w-full">
          <div className="bookshelf-row">
          {volumes.map((volume, idx) => {
            const bgColor =
              MATTE_SPINE_COLORS[idx % MATTE_SPINE_COLORS.length] ?? "#6B4C41";
            const isSelected = volume.id === selectedVolumeId;
            const volChapterCount = chapters.filter(
              (ch) => ch.volumeId === volume.id,
            ).length;

            return (
              <button
                key={volume.id}
                type="button"
                data-active={isSelected}
                onClick={() => {
                  setRenamingVolumeId(null);
                  setConfirmDeleteVolumeId(null);
                  setSelectedVolumeId((prev) =>
                    prev === volume.id ? null : volume.id,
                  );
                }}
                style={{ backgroundColor: bgColor }}
                title={`${volume.title}${isSelected ? " (Đang mở — bấm để đóng)" : ""}`}
                className="book-spine flex flex-col justify-between px-2 py-4 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B6E0B6]"
              >
                {isSelected ? (
                  <span className="book-ribbon" aria-hidden="true" />
                ) : null}

                {/* Top debossed gold-cream hairline band */}
                <div className="relative z-10 h-2 w-full border-y border-[#EADCC2]/25" />

                {/* Centered Roman numeral & subtle active indicator */}
                <div className="relative z-10 my-auto space-y-1.5 py-2">
                  <div className="font-serif text-[13px] font-bold tracking-wider text-[#EADCC2]">
                    TẬP {toRoman(idx)}
                  </div>
                  {isSelected ? (
                    <div className="font-sans text-[9px] font-medium uppercase tracking-widest text-[#EADCC2]/80">
                      Đang mở
                    </div>
                  ) : null}
                </div>

                {/* Bottom debossed gold-cream hairline band + chapter count */}
                <div className="relative z-10 space-y-2">
                  <div className="h-2 w-full border-y border-[#EADCC2]/25" />
                  <div className="truncate font-sans text-[10px] font-medium text-[#EADCC2]/70">
                    {volChapterCount} ch.
                  </div>
                </div>
              </button>
            );
          })}

          {/* Matching 224px Borderless Matte Ghost-Book "+ Thêm tập" Slot */}
          {addingVolume ? (
            <form
              onSubmit={handleCreateVolume}
              className="flex h-[224px] w-56 shrink-0 flex-col justify-between rounded-md border-0 bg-[#F2E8D2] p-4 shadow-[0_8px_20px_rgba(42,8,0,0.22)]"
            >
              <div className="space-y-1">
                <span className="font-serif text-[11px] font-bold uppercase tracking-[0.14em] text-[#775144]">
                  Tập {toRoman(volumes.length)}
                </span>
                <p className="font-sans text-[11px] text-[#775144]">
                  Đặt tên tập mới để xếp lên kệ
                </p>
              </div>
              <input
                type="text"
                autoFocus
                required
                value={newVolumeTitle}
                onChange={(e) => setNewVolumeTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setAddingVolume(false);
                    setNewVolumeTitle("");
                  }
                }}
                placeholder="VD: Khởi Đầu..."
                className="w-full rounded-md border-0 bg-[#FBF8F1] px-2.5 py-2 font-serif text-xs font-semibold text-[#2A0800] placeholder:text-[#775144]/55 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  disabled={creatingVolume || !newVolumeTitle.trim()}
                  className="flex-1 cursor-pointer rounded-md border-0 bg-[#2D5A3D] px-2.5 py-1.5 text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:opacity-50"
                >
                  {creatingVolume ? "Đang thêm..." : "Xếp lên kệ"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingVolume(false);
                    setNewVolumeTitle("");
                  }}
                  className="cursor-pointer rounded-md border-0 bg-[#2A0800]/8 px-2 py-1.5 text-xs text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
                >
                  <X aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingVolume(true)}
              className="add-volume-slot flex flex-col items-center justify-center gap-2 px-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A0800]"
            >
              <Plus aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span className="font-serif text-xs font-medium leading-tight">
                Thêm
                <br />
                tập
              </span>
            </button>
          )}
          </div>
        </div>
      </div>

      {/* 2. 3D Book-Opening Two-Page Spread (Selected Volume) */}
      {activeVolume ? (
        <div className="book-spread-stage">
          <div
            key={activeVolume.id}
            className="book-spread-open aged-paper-card relative grid overflow-hidden rounded-xl md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
          >
            {/* Archival paper grain */}
            <div
              aria-hidden="true"
              className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
            />

            {/* Central open-book spine crease shading */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[41.666%] z-10 hidden w-12 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#2A0800]/10 to-transparent md:block"
            />

            {/* Left Page: Volume Title Page */}
            <div className="relative flex flex-col justify-between border-b border-[#2A0800]/10 p-7 sm:p-9 md:border-r md:border-b-0 md:border-[#2A0800]/10">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-xs font-bold uppercase tracking-[0.18em] text-[#775144]">
                  Tập {toRoman(activeVolumeIndex)}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedVolumeId(null)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-0 bg-[#2A0800]/8 px-2.5 py-1 font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
                >
                  <X aria-hidden="true" className="h-3 w-3" />
                  <span>Đóng sách</span>
                </button>
              </div>

              <div className="my-8 text-center">
                {renamingVolumeId === activeVolume.id ? (
                  <div className="mx-auto max-w-xs space-y-3">
                    <input
                      type="text"
                      autoFocus
                      value={renameVolumeTitle}
                      onChange={(e) => setRenameVolumeTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleRenameVolume(activeVolume.id);
                        } else if (e.key === "Escape") {
                          setRenamingVolumeId(null);
                        }
                      }}
                      className="w-full rounded-md border-0 bg-[#FBF8F1] px-3 py-2 text-center font-serif text-lg font-bold text-[#2A0800] focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                    />
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={
                          busyId === activeVolume.id || !renameVolumeTitle.trim()
                        }
                        onClick={() => void handleRenameVolume(activeVolume.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#2D5A3D] px-3 py-1.5 text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_6px_rgba(45,90,61,0.28)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:opacity-50"
                      >
                        <Check aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Lưu tên</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingVolumeId(null)}
                        className="rounded-md bg-[#2A0800]/8 px-3 py-1.5 text-xs font-medium text-[#775144] hover:bg-[#2A0800]/14"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="font-serif text-2xl font-bold leading-snug tracking-tight text-[#2A0800] sm:text-3xl">
                      {activeVolume.title}
                    </h3>
                    <div
                      aria-hidden="true"
                      className="my-4 flex items-center justify-center gap-3"
                    >
                      <span className="h-px w-10 bg-[#775144]/30" />
                      <span className="text-[9px] text-[#775144]/75">◆</span>
                      <span className="h-px w-10 bg-[#775144]/30" />
                    </div>
                    <p className="font-sans text-xs font-medium text-[#775144]">
                      {activeVolumeChapters.length} chương ·{" "}
                      {activeVolumeWords.toLocaleString()} từ
                    </p>
                  </>
                )}
              </div>

              {/* Volume Controls: Reorder Left/Right, Rename, Delete */}
              <div className="border-t border-[#2A0800]/10 pt-4">
                {confirmDeleteVolumeId === activeVolume.id ? (
                  <div className="space-y-2.5 text-center">
                    <p className="text-xs font-medium text-[#2A0800]">
                      Xóa tập này? Toàn bộ chương sẽ được giữ lại ở mục Chương chưa xếp
                      tập.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === activeVolume.id}
                        onClick={() => void handleDeleteVolume(activeVolume.id)}
                        className="cursor-pointer rounded-md bg-[#9E2A2B] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[#7f2021] disabled:opacity-50"
                      >
                        Xác nhận xóa tập
                      </button>
                      <button
                        type="button"
                        disabled={busyId === activeVolume.id}
                        onClick={() => setConfirmDeleteVolumeId(null)}
                        className="rounded-md bg-[#2A0800]/8 px-3 py-1.5 text-xs font-medium text-[#775144] transition hover:bg-[#2A0800]/14"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Chuyển tập sang trái"
                        disabled={
                          busyId === activeVolume.id || activeVolumeIndex <= 0
                        }
                        onClick={() =>
                          void handleMoveVolume(activeVolumeIndex, -1)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-0 bg-[#2A0800]/8 px-2.5 py-1 text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-[#2A0800]/8"
                      >
                        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Trái</span>
                      </button>
                      <button
                        type="button"
                        aria-label="Chuyển tập sang phải"
                        disabled={
                          busyId === activeVolume.id ||
                          activeVolumeIndex >= volumes.length - 1
                        }
                        onClick={() =>
                          void handleMoveVolume(activeVolumeIndex, 1)
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border-0 bg-[#2A0800]/8 px-2.5 py-1 text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-[#2A0800]/8"
                      >
                        <span>Phải</span>
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingVolumeId(activeVolume.id);
                          setRenameVolumeTitle(activeVolume.title);
                        }}
                        className="cursor-pointer rounded-lg border-0 bg-[#2A0800]/8 px-2.5 py-1 text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
                      >
                        Đổi tên
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteVolumeId(activeVolume.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B] hover:text-[#FBF8F1]"
                      >
                        <Trash2 aria-hidden="true" className="h-3 w-3" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Page: Table of Contents (Mục lục) */}
            <div className="relative flex flex-col justify-between p-7 sm:p-9">
              <div className="space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#2A0800]/10 pb-3">
                  <h4 className="font-serif text-lg font-bold tracking-tight text-[#2A0800]">
                    Mục lục
                  </h4>
                  <span className="font-sans text-[11px] font-medium text-[#775144]">
                    {activeVolumeChapters.length} chương
                  </span>
                </div>

                {activeVolumeChapters.length === 0 ? (
                  <p className="py-4 font-serif text-sm italic text-[#775144]">
                    Trang mục lục còn trống. Hãy thêm chương đầu tiên cho tập này bên
                    dưới.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#2A0800]/6">
                    {activeVolumeChapters.map((ch, idx) =>
                      renderTocRow(ch, idx, activeVolumeChapters, false),
                    )}
                  </ul>
                )}
              </div>

              {/* Inline Chapter Creation at bottom of Right Page */}
              <form
                onSubmit={handleCreateTocChapter}
                className="mt-6 flex items-center gap-2.5 border-t border-[#2A0800]/10 pt-4"
              >
                <Plus
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#775144]"
                />
                <input
                  type="text"
                  value={newTocChapterTitle}
                  onChange={(e) => setNewTocChapterTitle(e.target.value)}
                  placeholder="Thêm chương mới vào mục lục..."
                  className="min-w-0 flex-1 bg-transparent py-1 font-serif text-sm text-[#2A0800] placeholder:italic placeholder:text-[#775144]/65 focus:outline-none"
                />
                {newTocChapterTitle.trim().length > 0 ? (
                  <button
                    type="submit"
                    disabled={creatingTocChapter}
                    className="cursor-pointer rounded-md bg-[#2D5A3D] px-3 py-1.5 font-sans text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_6px_rgba(45,90,61,0.28)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:opacity-50"
                  >
                    {creatingTocChapter ? "Đang thêm..." : "Thêm"}
                  </button>
                ) : null}
              </form>
            </div>
          </div>
        </div>
      ) : (
        <div className="aged-paper-card rounded-xl px-6 py-8 text-center">
          <div className="mx-auto inline-flex items-center gap-2 font-serif text-sm italic text-[#775144]">
            <BookOpen aria-hidden="true" className="h-4 w-4" />
            <span>
              {volumes.length > 0
                ? "Chọn một gáy sách trên kệ gỗ phía trên để mở trang mục lục."
                : "Kệ sách chưa có tập nào. Nhấn \"+ Thêm tập\" trên kệ gỗ để xếp tập đầu tiên."}
            </span>
          </div>
        </div>
      )}

      {/* 3. Lightweight Temporary Notice (rendered ONLY when unassigned chapters exist) */}
      {unassignedChapters.length > 0 ? (
        <section className="rounded-lg border-0 bg-[#F2E8D2]/85 px-5 py-4 shadow-[0_6px_18px_rgba(42,8,0,0.08)]">
          <div className="space-y-3">
            <h3 className="font-sans text-xs font-semibold text-[#2A0800]">
              {allUnassignedAreDrafts
                ? `Có ${unassignedChapters.length} chương nháp chưa được đưa vào tập nào`
                : `Có ${unassignedChapters.length} chương chưa được đưa vào tập nào`}
            </h3>

            <ul className="divide-y divide-[#2A0800]/10">
              {unassignedChapters.map((chapter) => {
                const isBusy = busyId === chapter.id;
                const isConfirming = confirmDeleteChapterId === chapter.id;

                return (
                  <li key={chapter.id} className="py-2.5 first:pt-1 last:pb-0">
                    {isConfirming ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#EADEC4]/85 px-3 py-2">
                        <span className="font-sans text-xs font-medium text-[#2A0800]">
                          Xóa chương &ldquo;{chapter.title}&rdquo;?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteChapter(chapter.id)}
                            className="cursor-pointer rounded-md bg-[#9E2A2B] px-2.5 py-1 text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[#7f2021] disabled:opacity-50"
                          >
                            Xác nhận
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteChapterId(null)}
                            className="cursor-pointer rounded-md bg-[#2A0800]/8 px-2.5 py-1 text-xs font-medium text-[#775144] transition hover:bg-[#2A0800]/14"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="truncate font-serif text-sm font-semibold text-[#2A0800]">
                            {chapter.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] text-[#775144]">
                            <span className="inline-flex items-center rounded-full border-0 bg-[#2A0800]/8 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#775144]">
                              {chapter.status === "published"
                                ? "Đã xuất bản"
                                : "Bản nháp"}
                            </span>
                            <span aria-hidden="true" className="text-[#775144]/45">
                              ·
                            </span>
                            <span>{chapter.wordCount.toLocaleString("vi-VN")} từ</span>
                            <span aria-hidden="true" className="text-[#775144]/45">
                              ·
                            </span>
                            <span>Cập nhật {formatViDate(chapter.updatedAt)}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <select
                            aria-label={`Đưa chương ${chapter.title} vào tập`}
                            value=""
                            disabled={isBusy || volumes.length === 0}
                            onChange={(e) => {
                              if (e.target.value) {
                                void handleAssignChapterVolume(chapter.id, e.target.value);
                              }
                            }}
                            className="cursor-pointer rounded-md border-0 bg-[#FBF8F1] px-2.5 py-1 font-sans text-xs font-medium text-[#2A0800] focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <option value="">
                              {volumes.length > 0
                                ? "Đưa vào tập..."
                                : "Hãy tạo tập trước"}
                            </option>
                            {volumes.map((vol, vIdx) => (
                              <option key={vol.id} value={vol.id}>
                                Tập {toRoman(vIdx)}: {vol.title}
                              </option>
                            ))}
                          </select>

                          <Link
                            href={`/studio/editor?novelId=${novelId}&chapterId=${chapter.id}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#A24936] px-2.5 py-1 font-sans text-xs font-semibold text-[#F2E8D2] shadow-xs transition-colors hover:bg-[#873A2A]"
                          >
                            <Feather aria-hidden="true" className="h-3 w-3" />
                            <span>Viết</span>
                          </Link>

                          <button
                            type="button"
                            aria-label={`Xóa ${chapter.title}`}
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteChapterId(chapter.id)}
                            className="cursor-pointer rounded p-1 text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B] hover:text-[#FBF8F1] disabled:opacity-30"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}
