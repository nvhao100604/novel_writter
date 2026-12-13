"use client";

import {
  updateVolumeInputSchema,
  type ChapterItem,
  type VolumeItem,
} from "@repo/contracts";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  BookPlus,
  Check,
  Feather,
  Image as ImageIcon,
  MoreHorizontal,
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

function PageCornerMark({
  position,
}: {
  position: "tl" | "tr" | "bl" | "br";
}) {
  const positionClass =
    position === "tl"
      ? "top-4 left-4 rotate-0"
      : position === "tr"
        ? "top-4 right-4 rotate-90"
        : position === "bl"
          ? "bottom-4 left-4 -rotate-90"
          : "bottom-4 right-4 rotate-180";

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 h-7 w-7 text-[#775144]/55 ${positionClass}`}
    >
      <path
        d="M6 2 V26 M2 6 H26"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <circle cx="6" cy="6" r="1.4" fill="currentColor" opacity="0.65" />
    </svg>
  );
}

function CurledPageTurnLeaf({
  direction = "forward",
  segmentIndex = 0,
  onComplete,
}: {
  direction?: "forward" | "backward";
  segmentIndex?: number;
  onComplete?: () => void;
}) {
  const isFirst = segmentIndex === 0;
  const isLast = segmentIndex === 7;
  const isReverse = direction === "backward";

  const wrapperClass = isFirst
    ? `${isReverse ? "page-turn-sheet-reverse page-turn-rev-0" : "page-turn-sheet page-turn-seg-0"} hidden md:block`
    : isReverse
      ? `page-turn-seg-reverse page-turn-rev-${segmentIndex}`
      : `page-turn-seg page-turn-seg-${segmentIndex}`;

  const firstMod = isFirst ? (isReverse ? " is-first-reverse" : " is-first") : "";
  const lastMod = isLast ? (isReverse ? " is-last-reverse" : " is-last") : "";

  return (
    <div
      aria-hidden="true"
      onAnimationEnd={
        isFirst
          ? (e) => {
              if (e.target === e.currentTarget) {
                onComplete?.();
              }
            }
          : undefined
      }
      className={wrapperClass}
    >
      <div className={`page-turn-face-front${firstMod}${lastMod}`} />
      <div className={`page-turn-face-back${firstMod}${lastMod}`} />
      {!isLast ? (
        <CurledPageTurnLeaf direction={direction} segmentIndex={segmentIndex + 1} />
      ) : null}
    </div>
  );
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
  const [hoveredVolumeId, setHoveredVolumeId] = useState<string | null>(null);
  const [turnKey, setTurnKey] = useState(0);
  const [turnDirection, setTurnDirection] = useState<"forward" | "backward">("forward");
  const [isTurning, setIsTurning] = useState(false);
  const hasAutoSelectedRef = useRef(false);
  const prevSelectedVolumeIdRef = useRef<string | null>(null);
  const prevSelectedVolumeIndexRef = useRef<number | null>(null);

  // Add volume inline popover on bookshelf
  const [addingVolume, setAddingVolume] = useState(false);
  const [newVolumeTitle, setNewVolumeTitle] = useState("");
  const [creatingVolume, setCreatingVolume] = useState(false);

  // Inline volume rename, cover editing, options popover & delete on Left Page
  const [renamingVolumeId, setRenamingVolumeId] = useState<string | null>(null);
  const [renameVolumeTitle, setRenameVolumeTitle] = useState("");
  const [editingCoverVolumeId, setEditingCoverVolumeId] = useState<string | null>(null);
  const [coverUrlDraft, setCoverUrlDraft] = useState("");
  const [coverFieldError, setCoverFieldError] = useState<string | null>(null);
  const [coverImageErrors, setCoverImageErrors] = useState<Record<string, boolean>>({});
  const [confirmDeleteVolumeId, setConfirmDeleteVolumeId] = useState<string | null>(null);
  const [volumeMenuOpen, setVolumeMenuOpen] = useState(false);
  const volumeMenuRef = useRef<HTMLDivElement | null>(null);

  // Inline chapter creation (Right Page TOC)
  const [newTocChapterTitle, setNewTocChapterTitle] = useState("");
  const [creatingTocChapter, setCreatingTocChapter] = useState(false);

  // Loose manuscript folio: quick-add unassigned draft & "Xếp vào tập" popover
  const [addingLooseDraft, setAddingLooseDraft] = useState(false);
  const [newLooseDraftTitle, setNewLooseDraftTitle] = useState("");
  const [creatingLooseDraft, setCreatingLooseDraft] = useState(false);
  const [assignPopoverChapterId, setAssignPopoverChapterId] = useState<string | null>(
    null,
  );
  const assignPopoverRef = useRef<HTMLDivElement | null>(null);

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

  // Trigger forward (Right -> Left) or reverse (Left -> Right) curling leaf whenever a volume opens or switches.
  useEffect(() => {
    const prevId = prevSelectedVolumeIdRef.current;
    const prevIdx = prevSelectedVolumeIndexRef.current;
    const nextIdx = selectedVolumeId
      ? volumes.findIndex((v) => v.id === selectedVolumeId)
      : -1;

    prevSelectedVolumeIdRef.current = selectedVolumeId;
    prevSelectedVolumeIndexRef.current = nextIdx >= 0 ? nextIdx : null;

    if (!selectedVolumeId) {
      setIsTurning(false);
      return;
    }

    if (prevId !== selectedVolumeId) {
      const nextDirection =
        prevIdx !== null && nextIdx >= 0 && nextIdx < prevIdx ? "backward" : "forward";
      setTurnDirection(nextDirection);
      setTurnKey((k) => k + 1);
      setIsTurning(true);
    }
  }, [selectedVolumeId, volumes]);

  // Safety timeout to clear the turning overlay in case reduced-motion skips onAnimationEnd.
  useEffect(() => {
    if (!isTurning) return;
    const timer = setTimeout(() => {
      setIsTurning(false);
    }, 1020);
    return () => clearTimeout(timer);
  }, [isTurning, turnKey]);

  // Close the discreet volume options popover on outside click or Escape.
  useEffect(() => {
    if (!volumeMenuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        volumeMenuRef.current &&
        !volumeMenuRef.current.contains(event.target as Node)
      ) {
        setVolumeMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setVolumeMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [volumeMenuOpen]);

  // Close the loose-manuscript "Xếp vào tập" popover on outside click or Escape.
  useEffect(() => {
    if (!assignPopoverChapterId) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        assignPopoverRef.current &&
        !assignPopoverRef.current.contains(event.target as Node)
      ) {
        setAssignPopoverChapterId(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAssignPopoverChapterId(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [assignPopoverChapterId]);

  function handleSelectVolume(volumeId: string | null) {
    setRenamingVolumeId(null);
    setEditingCoverVolumeId(null);
    setCoverFieldError(null);
    setConfirmDeleteVolumeId(null);
    setVolumeMenuOpen(false);
    setSelectedVolumeId(volumeId);
  }

  function startEditingVolumeCover(volume: VolumeItem) {
    setVolumeMenuOpen(false);
    setRenamingVolumeId(null);
    setConfirmDeleteVolumeId(null);
    setCoverFieldError(null);
    setCoverUrlDraft(volume.coverUrl ?? "");
    setEditingCoverVolumeId(volume.id);
  }

  async function handleSaveVolumeCover(volumeId: string, rawUrl: string | null) {
    const normalized = rawUrl && rawUrl.trim().length > 0 ? rawUrl.trim() : null;
    const parsed = updateVolumeInputSchema.safeParse({ coverUrl: normalized });
    if (!parsed.success) {
      setCoverFieldError(
        "Đường dẫn ảnh bìa không hợp lệ (cần bắt đầu bằng http:// hoặc https://).",
      );
      return;
    }

    setBusyId(volumeId);
    setCoverFieldError(null);
    setActionError(null);
    try {
      await updateVolume(volumeId, parsed.data);
      setCoverImageErrors((prev) => {
        if (!prev[volumeId]) return prev;
        const next = { ...prev };
        delete next[volumeId];
        return next;
      });
      setEditingCoverVolumeId(null);
      setCoverUrlDraft("");
    } catch (err) {
      handleError(err, "Không thể cập nhật ảnh bìa cho tập này.");
    } finally {
      setBusyId(null);
    }
  }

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

  async function handleCreateLooseDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newLooseDraftTitle.trim();
    if (!trimmed) return;

    setCreatingLooseDraft(true);
    setActionError(null);
    try {
      await createChapter({
        title: trimmed,
        volumeId: null,
      });
      setNewLooseDraftTitle("");
      setAddingLooseDraft(false);
    } catch (err) {
      handleError(err, "Không thể tạo bản thảo mới.");
    } finally {
      setCreatingLooseDraft(false);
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
  const prevVolume =
    activeVolumeIndex > 0 ? (volumes[activeVolumeIndex - 1] ?? null) : null;
  const nextVolume =
    activeVolumeIndex >= 0 && activeVolumeIndex < volumes.length - 1
      ? (volumes[activeVolumeIndex + 1] ?? null)
      : null;
  const activeVolumeChapters = activeVolume
    ? chapters.filter((ch) => ch.volumeId === activeVolume.id)
    : [];
  const activeVolumeWords = activeVolumeChapters.reduce(
    (sum, ch) => sum + ch.wordCount,
    0,
  );
  const unassignedChapters = chapters.filter((ch) => ch.volumeId === null);

  const ribbonTargetId = hoveredVolumeId ?? selectedVolumeId;
  const ribbonIndex = ribbonTargetId
    ? volumes.findIndex((v) => v.id === ribbonTargetId)
    : -1;
  const ribbonLiftY = hoveredVolumeId !== null ? -14 : selectedVolumeId !== null ? -10 : 0;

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
          <div
            className="bookshelf-row"
            data-hovering={hoveredVolumeId !== null ? "true" : undefined}
            onMouseLeave={() => setHoveredVolumeId(null)}
          >
            {/* Single shared gliding red bookmark ribbon following hovered or active book */}
            {ribbonIndex >= 0 ? (
              <span
                aria-hidden="true"
                className="book-ribbon"
                style={{
                  transform: `translate3d(${ribbonIndex * 82 + 12}px, ${ribbonLiftY}px, 0)`,
                }}
              />
            ) : null}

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
                onMouseEnter={() => setHoveredVolumeId(volume.id)}
                onFocus={() => setHoveredVolumeId(volume.id)}
                onBlur={() =>
                  setHoveredVolumeId((prev) => (prev === volume.id ? null : prev))
                }
                onClick={() =>
                  handleSelectVolume(selectedVolumeId === volume.id ? null : volume.id)
                }
                style={{ backgroundColor: bgColor }}
                title={`${volume.title}${isSelected ? " (Đang mở — bấm để đóng)" : ""}`}
                className="book-spine flex flex-col justify-between px-2 py-4 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B6E0B6]"
              >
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

      {/* 2. Open-Book Two-Page Spread with Multi-Segment Forward & Reverse Curling Paper Turn */}
      {activeVolume ? (
        <div className="book-spread-stage">
          {isTurning && turnKey > 0 ? (
            <CurledPageTurnLeaf
              key={`leaf-${turnKey}`}
              direction={turnDirection}
              onComplete={() => setIsTurning(false)}
            />
          ) : null}

          <div className="vintage-book-spread relative grid md:min-h-[540px] md:grid-cols-2 lg:min-h-[600px]">
            {/* Subtle engraved cross-bracket marks on all 4 outer corners */}
            <PageCornerMark position="tl" />
            <PageCornerMark position="tr" />
            <PageCornerMark position="bl" />
            <PageCornerMark position="br" />

            {/* Deep central spine gutter crease (exact 50% hinge matching .page-turn-sheet) */}
            <div aria-hidden="true" className="vintage-book-gutter hidden md:block" />

            {/* Left Page: Volume Cover & Title Page */}
            <div className="vintage-book-page relative flex flex-col justify-between p-10 sm:p-12 md:pr-14">
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="font-serif text-xs font-bold uppercase tracking-[0.18em] text-[#775144]">
                  Tập {toRoman(activeVolumeIndex)}
                </span>
              </div>

              <div
                key={`title-${activeVolume.id}-${turnKey}`}
                className={`${turnDirection === "forward" && turnKey > 0 ? "page-content-reveal " : ""}relative z-10 my-auto py-4 text-center`}
              >
                {/* Volume Cover Preview (2:3 vintage archival cover) */}
                <div className="mb-5 flex flex-col items-center">
                  <div className="relative aspect-[2/3] w-28 overflow-hidden rounded-l-xs rounded-r-md shadow-[0_8px_20px_rgba(42,8,0,0.2)] sm:w-32">
                    {activeVolume.coverUrl && !coverImageErrors[activeVolume.id] ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activeVolume.coverUrl}
                          alt={`Ảnh bìa ${activeVolume.title}`}
                          onError={() =>
                            setCoverImageErrors((prev) => ({
                              ...prev,
                              [activeVolume.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/30 via-black/8 to-transparent"
                        />
                      </>
                    ) : (
                      <div
                        style={{
                          backgroundColor:
                            MATTE_SPINE_COLORS[
                              activeVolumeIndex % MATTE_SPINE_COLORS.length
                            ] ?? "#6B4C41",
                        }}
                        className="relative flex h-full w-full flex-col justify-between p-2.5 pl-3.5 text-[#F2E8D2]"
                      >
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/30 via-black/8 to-transparent"
                        />
                        <div className="flex h-full w-full flex-col items-center justify-between rounded-[2px] border border-[#F2E8D2]/25 px-2 py-3 text-center">
                          <span className="font-sans text-[8px] font-semibold uppercase tracking-[0.18em] text-[#F2E8D2]/75">
                            Tập {toRoman(activeVolumeIndex)}
                          </span>
                          <p className="line-clamp-3 font-serif text-[11px] font-bold leading-snug text-[#F2E8D2]">
                            {activeVolume.title}
                          </p>
                          <span className="h-px w-5 bg-[#F2E8D2]/30" />
                        </div>
                      </div>
                    )}
                  </div>

                  {editingCoverVolumeId === activeVolume.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSaveVolumeCover(activeVolume.id, coverUrlDraft);
                      }}
                      className="mt-3 w-full max-w-xs space-y-2"
                    >
                      <input
                        type="url"
                        autoFocus
                        value={coverUrlDraft}
                        onChange={(e) => {
                          setCoverUrlDraft(e.target.value);
                          setCoverFieldError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            setEditingCoverVolumeId(null);
                            setCoverFieldError(null);
                          }
                        }}
                        placeholder="https://example.com/volume-cover.jpg"
                        className="w-full rounded-md border-0 bg-[#FBF8F1] px-3 py-1.5 font-sans text-xs text-[#2A0800] placeholder:text-[#775144]/55 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                      />
                      {coverFieldError ? (
                        <p className="text-[11px] font-medium text-[#9E2A2B]">
                          {coverFieldError}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="submit"
                          disabled={busyId === activeVolume.id}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border-0 bg-[#2D5A3D] px-3 py-1 text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_6px_rgba(45,90,61,0.25)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:opacity-50"
                        >
                          <Check aria-hidden="true" className="h-3 w-3" />
                          <span>Lưu ảnh bìa</span>
                        </button>
                        {activeVolume.coverUrl ? (
                          <button
                            type="button"
                            disabled={busyId === activeVolume.id}
                            onClick={() =>
                              void handleSaveVolumeCover(activeVolume.id, null)
                            }
                            className="cursor-pointer border-0 bg-transparent px-2 py-1 text-xs font-medium text-[#9E2A2B] transition-colors hover:underline disabled:opacity-50"
                          >
                            Xóa ảnh
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCoverVolumeId(null);
                            setCoverFieldError(null);
                          }}
                          className="cursor-pointer border-0 bg-transparent px-2 py-1 text-xs font-medium text-[#775144] transition-colors hover:text-[#2A0800]"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditingVolumeCover(activeVolume)}
                      className="mt-2.5 inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent font-sans text-[11px] font-medium text-[#775144]/80 transition-colors hover:text-[#2A0800]"
                    >
                      <ImageIcon aria-hidden="true" className="h-3 w-3" />
                      <span>
                        {activeVolume.coverUrl ? "Đổi ảnh bìa" : "Thêm ảnh bìa"}
                      </span>
                    </button>
                  )}

                  {coverImageErrors[activeVolume.id] &&
                  activeVolume.coverUrl &&
                  editingCoverVolumeId !== activeVolume.id ? (
                    <p className="mt-1 text-[11px] text-[#775144]/80">
                      Không tải được ảnh bìa — đang hiển thị bìa mặc định.
                    </p>
                  ) : null}
                </div>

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
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border-0 bg-[#2D5A3D] px-3 py-1.5 text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_6px_rgba(45,90,61,0.28)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:opacity-50"
                      >
                        <Check aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Lưu tên</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingVolumeId(null)}
                        className="cursor-pointer border-0 bg-transparent px-3 py-1.5 text-xs font-medium text-[#775144] transition-colors hover:text-[#2A0800]"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setVolumeMenuOpen(false);
                        setRenamingVolumeId(activeVolume.id);
                        setRenameVolumeTitle(activeVolume.title);
                      }}
                      title="Nhấn để đổi tên tập"
                      className="group inline-flex max-w-full cursor-pointer items-center justify-center gap-2 border-0 bg-transparent px-2 py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#775144]"
                    >
                      <span className="font-serif text-2xl font-bold leading-snug tracking-tight text-[#2A0800] transition-colors group-hover:text-[#775144] sm:text-3xl">
                        {activeVolume.title}
                      </span>
                      <Feather
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#775144] opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60"
                      />
                    </button>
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

              {/* Left Page Footer: Previous Volume Navigation + Discreet Volume Options Menu */}
              <div className="relative z-10 pt-4">
                {confirmDeleteVolumeId === activeVolume.id ? (
                  <div className="space-y-2.5 text-center">
                    <p className="text-xs font-medium text-[#2A0800]">
                      Xóa tập này? Toàn bộ chương sẽ được giữ lại ở mục Chương chưa xếp
                      tập.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        disabled={busyId === activeVolume.id}
                        onClick={() => void handleDeleteVolume(activeVolume.id)}
                        className="cursor-pointer rounded-md border-0 bg-[#9E2A2B] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[#7f2021] disabled:opacity-50"
                      >
                        Xác nhận xóa tập
                      </button>
                      <button
                        type="button"
                        disabled={busyId === activeVolume.id}
                        onClick={() => setConfirmDeleteVolumeId(null)}
                        className="cursor-pointer border-0 bg-transparent px-2.5 py-1.5 text-xs font-medium text-[#775144] transition-colors hover:text-[#2A0800]"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="relative flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {prevVolume ? (
                        <button
                          type="button"
                          onClick={() => handleSelectVolume(prevVolume.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent font-serif text-xs font-medium text-[#775144]/80 transition-colors hover:text-[#2A0800]"
                        >
                          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Tập {toRoman(activeVolumeIndex - 1)}</span>
                        </button>
                      ) : null}
                    </div>

                    <div ref={volumeMenuRef} className="relative shrink-0">
                      <button
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={volumeMenuOpen}
                        onClick={() => setVolumeMenuOpen((open) => !open)}
                        className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent px-1 py-1 font-sans text-xs font-medium text-[#775144]/75 transition-colors hover:text-[#2A0800]"
                      >
                        <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
                        <span>Tùy chọn tập</span>
                      </button>

                      {volumeMenuOpen ? (
                        <div
                          role="menu"
                          className="absolute right-0 bottom-full z-30 mb-2 min-w-[175px] rounded-lg border-0 bg-[#FBF8F1] py-1.5 shadow-[0_8px_24px_rgba(42,8,0,0.16)]"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setVolumeMenuOpen(false);
                              setEditingCoverVolumeId(null);
                              setRenamingVolumeId(activeVolume.id);
                              setRenameVolumeTitle(activeVolume.title);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3.5 py-2 text-left font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/6"
                          >
                            <Feather aria-hidden="true" className="h-3.5 w-3.5 text-[#775144]" />
                            <span>Đổi tên tập</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => startEditingVolumeCover(activeVolume)}
                            className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3.5 py-2 text-left font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/6"
                          >
                            <ImageIcon aria-hidden="true" className="h-3.5 w-3.5 text-[#775144]" />
                            <span>
                              {activeVolume.coverUrl ? "Đổi ảnh bìa tập" : "Thêm ảnh bìa tập"}
                            </span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            disabled={
                              busyId === activeVolume.id || activeVolumeIndex <= 0
                            }
                            onClick={() => {
                              setVolumeMenuOpen(false);
                              void handleMoveVolume(activeVolumeIndex, -1);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3.5 py-2 text-left font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/6 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                          >
                            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 text-[#775144]" />
                            <span>Dịch sang trái</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            disabled={
                              busyId === activeVolume.id ||
                              activeVolumeIndex >= volumes.length - 1
                            }
                            onClick={() => {
                              setVolumeMenuOpen(false);
                              void handleMoveVolume(activeVolumeIndex, 1);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3.5 py-2 text-left font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/6 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                          >
                            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-[#775144]" />
                            <span>Dịch sang phải</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setVolumeMenuOpen(false);
                              setConfirmDeleteVolumeId(activeVolume.id);
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3.5 py-2 text-left font-sans text-xs font-medium text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B]/8"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            <span>Xóa tập</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Page: Table of Contents (Mục lục) */}
            <div className="vintage-book-page relative flex flex-col justify-between p-10 sm:p-12 md:pl-14">
              <div
                key={`toc-${activeVolume.id}-${turnKey}`}
                className={`${turnDirection === "backward" && turnKey > 0 ? "page-content-reveal " : ""}relative z-10 flex-1`}
              >
                <div className="mb-6 flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2.5">
                    <h4 className="font-serif text-lg font-bold tracking-tight text-[#2A0800]">
                      Mục lục
                    </h4>
                    <span className="font-sans text-[11px] font-medium text-[#775144]">
                      {activeVolumeChapters.length} chương
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectVolume(null)}
                    className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent font-sans text-xs font-medium text-[#775144] transition-colors hover:text-[#2A0800]"
                  >
                    <span>Đóng</span>
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>

                {activeVolumeChapters.length === 0 ? (
                  <p className="py-4 font-serif text-sm italic text-[#775144]">
                    Trang mục lục còn trống. Hãy thêm chương đầu tiên cho tập này bên
                    dưới.
                  </p>
                ) : (
                  <ul>
                    {activeVolumeChapters.map((ch, idx) =>
                      renderTocRow(ch, idx, activeVolumeChapters, false),
                    )}
                  </ul>
                )}

                {/* Inline Chapter Creation blending seamlessly as the next TOC line */}
                <form
                  onSubmit={handleCreateTocChapter}
                  className="mt-4 flex items-center gap-2.5 py-2"
                >
                  <Plus
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#775144]/75"
                  />
                  <input
                    type="text"
                    value={newTocChapterTitle}
                    onChange={(e) => setNewTocChapterTitle(e.target.value)}
                    placeholder="Thêm chương mới vào mục lục..."
                    className="min-w-0 flex-1 border-b border-dotted border-transparent bg-transparent py-1 font-serif text-sm text-[#2A0800] placeholder:italic placeholder:text-[#775144]/80 transition-colors focus:border-[#775144]/35 focus:outline-none"
                  />
                  {newTocChapterTitle.trim().length > 0 ? (
                    <button
                      type="submit"
                      disabled={creatingTocChapter}
                      className="cursor-pointer rounded-md border-0 bg-[#2D5A3D] px-3 py-1 font-sans text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_6px_rgba(45,90,61,0.25)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:opacity-50"
                    >
                      {creatingTocChapter ? "Đang thêm..." : "Thêm"}
                    </button>
                  ) : null}
                </form>
              </div>

              {/* Right Page Footer: Next Volume Navigation calling the shared handleSelectVolume */}
              {nextVolume ? (
                <div className="relative z-10 flex justify-end pt-4">
                  <button
                    type="button"
                    onClick={() => handleSelectVolume(nextVolume.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent font-serif text-xs font-medium text-[#775144]/80 transition-colors hover:text-[#2A0800]"
                  >
                    <span>Tập {toRoman(activeVolumeIndex + 1)}</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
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

      {/* 3. Loose Manuscript Folio & Appendix ("Xấp bản thảo rời") */}
      <section className="relative rounded-md border-0 bg-[#F4EAD5] p-8 shadow-[0_4px_0_-1px_#e4d4b7,0_8px_0_-2px_#d6c29f,0_16px_32px_rgba(42,8,0,0.16)] sm:p-10">
        {/* Matte archival paper backdrop clipped cleanly to rounded corners */}
        <div
          aria-hidden="true"
          className="vintage-book-page pointer-events-none absolute inset-0 overflow-hidden rounded-md"
        />

        <div className="relative z-10">
          {/* Literary Section Header & Quick-Add Action */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-serif text-2xl font-bold tracking-tight text-[#2A0800]">
                  Phụ lục &amp; Bản thảo rời
                </h3>
                <span className="inline-flex items-center rounded-full border-0 bg-[#2A0800]/8 px-2.5 py-0.5 font-sans text-xs font-medium text-[#775144]">
                  {unassignedChapters.length} bản thảo
                </span>
              </div>
              <p className="font-sans text-sm text-[#775144]">
                Nơi lưu các chương ngoại truyện, ý tưởng nháp hoặc bản thảo chưa xếp vào
                tập nào.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setAddingLooseDraft((open) => !open)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#2D5A3D] px-4 py-2 font-sans text-sm font-medium text-[#F2E8D2] shadow-xs transition-colors hover:bg-[#22452E] active:translate-y-px"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              <span>Viết bản thảo mới</span>
            </button>
          </div>

          {/* Inline Quick-Add Loose Draft Sheet */}
          {addingLooseDraft ? (
            <form
              onSubmit={handleCreateLooseDraft}
              className="mt-5 flex flex-wrap items-center gap-3 rounded-md border-0 bg-[#FBF8F1] p-4 shadow-[0_3px_10px_rgba(42,8,0,0.07)]"
            >
              <input
                type="text"
                autoFocus
                required
                value={newLooseDraftTitle}
                onChange={(e) => setNewLooseDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setAddingLooseDraft(false);
                    setNewLooseDraftTitle("");
                  }
                }}
                placeholder="Đặt tiêu đề cho bản thảo mới..."
                className="min-w-0 flex-1 rounded-md border-0 bg-[#F2E8D2]/60 px-3.5 py-2 font-serif text-sm text-[#2A0800] placeholder:italic placeholder:text-[#775144]/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={creatingLooseDraft || !newLooseDraftTitle.trim()}
                  className="cursor-pointer rounded-md border-0 bg-[#2D5A3D] px-4 py-2 font-sans text-xs font-semibold text-[#F2E8D2] shadow-xs transition-colors hover:bg-[#22452E] disabled:opacity-50"
                >
                  {creatingLooseDraft ? "Đang tạo..." : "Tạo bản thảo"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingLooseDraft(false);
                    setNewLooseDraftTitle("");
                  }}
                  className="cursor-pointer rounded-md border-0 bg-[#2A0800]/8 px-3 py-2 font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
                >
                  Hủy
                </button>
              </div>
            </form>
          ) : null}

          {/* 2-Column Grid of Loose Ivory Manuscript Cards */}
          {unassignedChapters.length === 0 ? (
            <p className="mt-6 font-serif text-sm italic text-[#775144]">
              Chưa có bản thảo rời nào. Nhấn &ldquo;+ Viết bản thảo mới&rdquo; khi bạn
              muốn ghi nhanh một ngoại truyện hoặc chương nháp độc lập.
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {unassignedChapters.map((chapter) => {
                const isBusy = busyId === chapter.id;
                const isConfirming = confirmDeleteChapterId === chapter.id;
                const isAssignOpen = assignPopoverChapterId === chapter.id;

                return (
                  <article
                    key={chapter.id}
                    className={`relative flex flex-col justify-between gap-4 rounded-md border-0 bg-[#FBF8F1] p-5 shadow-[0_3px_10px_rgba(42,8,0,0.07)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(42,8,0,0.12)] ${
                      isAssignOpen ? "z-20" : "z-0"
                    }`}
                  >
                    {isConfirming ? (
                      <div className="flex flex-1 flex-col justify-between gap-4">
                        <div className="space-y-1">
                          <p className="font-serif text-base font-bold text-[#2A0800]">
                            Xóa bản thảo &ldquo;{chapter.title}&rdquo;?
                          </p>
                          <p className="font-sans text-xs text-[#775144]">
                            Hành động này không thể hoàn tác.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteChapter(chapter.id)}
                            className="cursor-pointer rounded-md border-0 bg-[#9E2A2B] px-3.5 py-2 font-sans text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[#7f2021] disabled:opacity-50"
                          >
                            Xác nhận xóa
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteChapterId(null)}
                            className="cursor-pointer rounded-md border-0 bg-[#2A0800]/8 px-3.5 py-2 font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Top: Serif Title + Borderless Status Pill + Metadata */}
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="font-serif text-lg font-bold leading-snug text-[#2A0800]">
                              {chapter.title}
                            </h4>
                            <span className="shrink-0 rounded-full border-0 bg-[#2A0800]/8 px-2.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#775144]">
                              {chapter.status === "published"
                                ? "Đã xuất bản"
                                : "Bản nháp"}
                            </span>
                          </div>
                          <p className="font-sans text-xs text-[#775144]">
                            {chapter.wordCount.toLocaleString("vi-VN")} từ · Cập nhật{" "}
                            {formatViDate(chapter.updatedAt)}
                          </p>
                        </div>

                        {/* Bottom Action Row: Xếp vào tập popover + Viết tiếp + Delete */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <div
                              ref={isAssignOpen ? assignPopoverRef : undefined}
                              className="relative"
                            >
                              <button
                                type="button"
                                aria-haspopup="menu"
                                aria-expanded={isAssignOpen}
                                disabled={isBusy}
                                onClick={() =>
                                  setAssignPopoverChapterId((prev) =>
                                    prev === chapter.id ? null : chapter.id,
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border-0 bg-[#2A0800]/8 px-3 py-2 font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15 disabled:opacity-50"
                              >
                                <BookPlus aria-hidden="true" className="h-3.5 w-3.5" />
                                <span>Xếp vào tập</span>
                              </button>

                              {isAssignOpen ? (
                                <div
                                  role="menu"
                                  className="absolute bottom-full left-0 z-30 mb-2 min-w-[195px] rounded-lg border-0 bg-[#FBF8F1] py-1.5 shadow-[0_10px_24px_rgba(42,8,0,0.16)]"
                                >
                                  {volumes.length === 0 ? (
                                    <p className="px-3.5 py-2 font-sans text-xs italic text-[#775144]">
                                      Hãy tạo ít nhất một tập trên kệ gỗ phía trên trước.
                                    </p>
                                  ) : (
                                    volumes.map((vol, vIdx) => (
                                      <button
                                        key={vol.id}
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setAssignPopoverChapterId(null);
                                          void handleAssignChapterVolume(
                                            chapter.id,
                                            vol.id,
                                          );
                                        }}
                                        className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3.5 py-2 text-left font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/6"
                                      >
                                        <span className="shrink-0 font-serif font-bold text-[#775144]">
                                          Tập {toRoman(vIdx)}
                                        </span>
                                        <span className="truncate">— {vol.title}</span>
                                      </button>
                                    ))
                                  )}
                                </div>
                              ) : null}
                            </div>

                            <Link
                              href={`/studio/editor?novelId=${novelId}&chapterId=${chapter.id}`}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border-0 bg-[#A24936] px-3.5 py-2 font-sans text-xs font-medium text-[#F2E8D2] shadow-xs transition-colors hover:bg-[#873A2A]"
                            >
                              <Feather aria-hidden="true" className="h-3.5 w-3.5" />
                              <span>Viết tiếp</span>
                            </Link>
                          </div>

                          <button
                            type="button"
                            aria-label={`Xóa ${chapter.title}`}
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteChapterId(chapter.id)}
                            className="cursor-pointer rounded-md border-0 bg-transparent p-2 text-[#775144]/60 transition-colors hover:bg-[#9E2A2B]/10 hover:text-[#9E2A2B] disabled:opacity-30"
                          >
                            <Trash2 aria-hidden="true" className="h-4 w-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
