"use client";

import { ArrowLeft, BookOpen, Check, Feather, RotateCcw, Save } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ManuscriptEditor } from "@/components/studio/manuscript-editor";
import {
  useChapterEditorController,
  useNovelVolumes,
  useStudioNovel,
} from "@/hooks";

function ChapterEditorWorkspace() {
  const searchParams = useSearchParams();
  const novelId = searchParams.get("novelId");
  const chapterId = searchParams.get("chapterId");

  const [restoreVersion, setRestoreVersion] = useState(0);

  const { data: novelData } = useStudioNovel(novelId);
  const { data: volumesData } = useNovelVolumes(novelId);

  const {
    chapter,
    isLoading,
    loadError,
    title,
    draftContent,
    setTitle,
    setDraftContent,
    isDirty,
    isPublished,
    hasUnpublishedChanges,
    liveWordCount,
    saveStatus,
    publishStatus,
    lastSavedAt,
    error,
    hasLocalRecovery,
    localRecoverySavedAt,
    restoreLocalDraft,
    discardLocalDraft,
    saveDraft,
    publish,
    unpublish,
  } = useChapterEditorController({ novelId, chapterId });

  const backHref = novelId ? `/studio/novels/${novelId}` : "/studio";

  if (!novelId || !chapterId) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="aged-paper-card rounded-xl p-10 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#2A0800]/8 text-[#775144]">
            <Feather aria-hidden="true" className="h-6 w-6" strokeWidth={1.7} />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#2A0800]">
            Chọn một chương để bắt đầu viết
          </h1>
          <p className="text-sm leading-relaxed text-[#775144]">
            Hãy mở một tác phẩm trong Author Studio và chọn chương bạn muốn soạn thảo từ
            mục lục.
          </p>
          <div className="pt-2">
            <Link
              href="/studio"
              className="inline-flex items-center gap-2 rounded-md bg-[#775144] px-4 py-2 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35]"
            >
              <BookOpen aria-hidden="true" className="h-4 w-4" />
              <span>Quay lại Author Studio</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <div className="h-4 w-36 rounded bg-[#2A0800]/15" />
          <div className="h-8 w-28 rounded-md bg-[#2A0800]/15" />
        </div>
        <div className="mx-auto min-h-[78vh] max-w-3xl rounded-sm bg-[#F2E8D2] px-10 py-14 shadow-[inset_0_0_40px_rgba(42,8,0,0.08),0_14px_38px_rgba(42,8,0,0.14)] md:px-16 md:py-16 space-y-6">
          <div className="mx-auto h-3.5 w-48 rounded bg-[#2A0800]/10" />
          <div className="mx-auto h-9 w-2/3 rounded bg-[#2A0800]/12" />
          <div className="space-y-3 pt-8">
            <div className="h-4 w-full rounded bg-[#2A0800]/8" />
            <div className="h-4 w-11/12 rounded bg-[#2A0800]/8" />
            <div className="h-4 w-4/5 rounded bg-[#2A0800]/8" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !chapter) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#2A0800]/10 px-3.5 py-1.5 font-sans text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/18"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Quay lại kệ sách</span>
        </Link>
        <div className="aged-paper-card rounded-xl p-8 text-center space-y-3">
          <h1 className="font-serif text-xl font-bold text-[#2A0800]">
            Không thể mở bản thảo chương này
          </h1>
          <p className="text-sm text-[#775144]">
            {loadError?.message || "Chương không tồn tại hoặc bạn không có quyền truy cập."}
          </p>
        </div>
      </div>
    );
  }

  const novelTitle = novelData?.novel.title ?? "Bản thảo";
  const matchedVolume = volumesData?.items.find((v) => v.id === chapter.volumeId);
  const runningHeader = matchedVolume
    ? `${novelTitle} · ${matchedVolume.title}`
    : `${novelTitle} · Phụ lục`;

  const saveStatusLabel =
    saveStatus === "saving"
      ? "Đang lưu..."
      : saveStatus === "error"
        ? "Lỗi khi lưu"
        : isDirty
          ? "Chưa lưu (Ctrl+S)"
          : lastSavedAt
            ? "Đã lưu bản thảo"
            : "Sẵn sàng";

  const isPublishing = publishStatus === "publishing";
  const isUnpublishing = publishStatus === "unpublishing";
  const isBusy = saveStatus === "saving" || isPublishing || isUnpublishing;

  return (
    <div className="space-y-6 pb-12">
      {/* Slim, distraction-free Top Writing Bar */}
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#2A0800]/10 px-3.5 py-1.5 font-sans text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/18"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Quay lại kệ sách</span>
        </Link>

        <div className="flex flex-wrap items-center gap-3 font-sans text-xs">
          <span className="font-medium text-[#2A0800]/75">
            {saveStatusLabel}
          </span>
          <span className="text-[#2A0800]/30" aria-hidden="true">
            ·
          </span>
          <span className="font-medium text-[#2A0800]/80">
            {liveWordCount.toLocaleString()} từ
          </span>

          <button
            type="button"
            disabled={isBusy || !isDirty}
            onClick={() => void saveDraft()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#2A0800]/10 px-3.5 py-1.5 text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/18 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {saveStatus === "saved" && !isDirty ? (
              <Check aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <Save aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            <span>Lưu</span>
          </button>

          {isPublished ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void unpublish()}
              className="cursor-pointer rounded-lg border-0 bg-[#9E2A2B]/12 px-3 py-1.5 text-xs font-medium text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B] hover:text-[#FBF8F1] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isUnpublishing ? "Đang gỡ..." : "Hủy xuất bản"}
            </button>
          ) : null}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void publish()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#2D5A3D] px-4 py-1.5 text-xs font-medium text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Feather aria-hidden="true" className="h-3.5 w-3.5" />
            <span>
              {isPublishing
                ? "Đang xuất bản..."
                : isPublished && hasUnpublishedChanges
                  ? "Cập nhật xuất bản"
                  : isPublished
                    ? "Đã xuất bản"
                    : "Xuất bản"}
            </span>
          </button>
        </div>
      </div>

      {/* Optional local recovery banner */}
      {hasLocalRecovery ? (
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F2E8D2] px-5 py-3 text-xs text-[#2A0800] shadow-[0_6px_18px_rgba(42,8,0,0.12)]">
          <div className="flex items-center gap-2">
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5 text-[#775144]" />
            <span>
              Tìm thấy bản sao lưu cục bộ mới hơn
              {localRecoverySavedAt
                ? ` (${new Date(localRecoverySavedAt).toLocaleTimeString()})`
                : ""}
              .
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                restoreLocalDraft();
                setRestoreVersion((v) => v + 1);
              }}
              className="rounded-md bg-[#775144] px-3 py-1 font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35]"
            >
              Khôi phục
            </button>
            <button
              type="button"
              onClick={discardLocalDraft}
              className="rounded-md bg-[#2A0800]/8 px-3 py-1 font-medium text-[#775144] transition hover:bg-[#2A0800]/14"
            >
              Bỏ qua
            </button>
          </div>
        </div>
      ) : null}

      {/* Error banner */}
      {error ? (
        <div
          role="alert"
          className="mx-auto max-w-3xl rounded-lg bg-[#F2E8D2] px-5 py-3 text-xs font-medium text-red-900 shadow-[0_6px_18px_rgba(42,8,0,0.12)]"
        >
          {error.message}
        </div>
      ) : null}

      {/* Centered Tactile Aged-Paper Manuscript Sheet resting on Celadon desk */}
      <article className="relative mx-auto min-h-[78vh] max-w-3xl overflow-hidden rounded-sm bg-[#F2E8D2] px-10 py-14 shadow-[inset_0_0_40px_rgba(42,8,0,0.08),0_14px_38px_rgba(42,8,0,0.14)] md:px-16 md:py-16">
        {/* Inline SVG fractalNoise archival paper grain */}
        <div
          aria-hidden="true"
          className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
        />

        <div className="relative">
          {/* Muted running header */}
          <p className="text-center font-sans text-xs font-medium tracking-wider text-[#775144]">
            {runningHeader}
          </p>

          {/* Borderless large Serif Chapter Title input */}
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tiêu đề chương..."
            aria-label="Chapter title"
            className="mt-5 block w-full bg-transparent text-center font-serif text-3xl font-bold tracking-tight text-[#2A0800] placeholder:text-[#775144]/45 focus:outline-none"
          />

          {/* Delicate centered literary ornament divider */}
          <div
            aria-hidden="true"
            className="my-6 flex items-center justify-center gap-3"
          >
            <span className="h-px w-14 bg-[#775144]/30" />
            <span className="text-[10px] leading-none text-[#775144]/75">◆</span>
            <span className="h-px w-14 bg-[#775144]/30" />
          </div>

          {/* Rich-Text Manuscript Editor */}
          <ManuscriptEditor
            value={draftContent}
            onChange={setDraftContent}
            hydrationKey={`${chapter.id}:${restoreVersion}`}
          />
        </div>
      </article>
    </div>
  );
}

export default function StudioEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto min-h-[78vh] max-w-3xl rounded-sm bg-[#F2E8D2] px-10 py-14 shadow-[inset_0_0_40px_rgba(42,8,0,0.08),0_14px_38px_rgba(42,8,0,0.14)]" />
      }
    >
      <ChapterEditorWorkspace />
    </Suspense>
  );
}
