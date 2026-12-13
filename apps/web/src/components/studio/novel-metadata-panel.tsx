"use client";

import {
  updateNovelInputSchema,
  updateVolumeInputSchema,
  type NovelDetail,
  type NovelStatus,
} from "@repo/contracts";
import {
  BookOpen,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Feather,
  Link2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useNovelMutations, useNovelVolumes, useVolumeMutations } from "@/hooks";
import { ApiClientError } from "@/lib/api-client";

interface FieldErrors {
  title?: string;
  slug?: string;
  synopsis?: string;
  status?: string;
}

const PRIMARY_STATUS_OPTIONS: Array<{ value: NovelStatus; label: string }> = [
  { value: "ongoing", label: "Đang viết" },
  { value: "completed", label: "Hoàn thành" },
  { value: "draft", label: "Riêng tư (Nháp)" },
];

const STATUS_COVER_LABELS: Record<NovelStatus, string> = {
  draft: "Bản nháp",
  ongoing: "Đang viết",
  completed: "Hoàn thành",
  hiatus: "Tạm ngưng",
};

export function NovelMetadataPanel({ novel }: { novel: NovelDetail }) {
  const { updateNovel } = useNovelMutations();
  const { data: volumesData } = useNovelVolumes(novel.id);
  const { createVolume, updateVolume } = useVolumeMutations(novel.id);

  const primaryVolume = volumesData?.items[0] ?? null;

  const [title, setTitle] = useState(novel.title);
  const [slug, setSlug] = useState(novel.slug);
  const [synopsis, setSynopsis] = useState(novel.synopsis ?? "");
  const [status, setStatus] = useState<NovelStatus>(novel.status);

  const [editingSlug, setEditingSlug] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [coverPopoverOpen, setCoverPopoverOpen] = useState(false);
  const [coverUrlDraft, setCoverUrlDraft] = useState(novel.coverUrl ?? "");
  const [coverFieldError, setCoverFieldError] = useState<string | null>(null);
  const [savingCover, setSavingCover] = useState(false);
  const [coverImageError, setCoverImageError] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const synopsisRef = useRef<HTMLTextAreaElement | null>(null);
  const coverPopoverRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setTitle(novel.title);
    setSlug(novel.slug);
    setSynopsis(novel.synopsis ?? "");
    setStatus(novel.status);
    setCoverImageError(false);
    setCoverUrlDraft(novel.coverUrl ?? "");
  }, [novel.id, novel.title, novel.slug, novel.synopsis, novel.coverUrl, novel.status]);

  // Auto-grow the borderless synopsis textarea smoothly as the author writes.
  useLayoutEffect(() => {
    const el = synopsisRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(104, el.scrollHeight)}px`;
  }, [synopsis]);

  // Close the cover popover on outside click or Escape.
  useEffect(() => {
    if (!coverPopoverOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        coverPopoverRef.current &&
        !coverPopoverRef.current.contains(event.target as Node)
      ) {
        setCoverPopoverOpen(false);
        setCoverFieldError(null);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCoverPopoverOpen(false);
        setCoverFieldError(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [coverPopoverOpen]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const normalizedSynopsis = synopsis.trim().length > 0 ? synopsis.trim() : null;
  const normalizedServerSynopsis =
    novel.synopsis && novel.synopsis.trim().length > 0 ? novel.synopsis.trim() : null;

  const hasUnsavedChanges =
    title.trim() !== novel.title ||
    normalizedSynopsis !== normalizedServerSynopsis ||
    status !== novel.status ||
    slug.trim() !== novel.slug;

  const statusOptions =
    status === "hiatus" || novel.status === "hiatus"
      ? [...PRIMARY_STATUS_OPTIONS, { value: "hiatus" as const, label: "Tạm ngưng" }]
      : PRIMARY_STATUS_OPTIONS;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasUnsavedChanges) return;

    setFieldErrors({});
    setApiError(null);

    const trimmedSlug = slug.trim();
    const payload = {
      title,
      slug: trimmedSlug !== novel.slug ? trimmedSlug : undefined,
      synopsis: normalizedSynopsis,
      status,
    };

    const parsed = updateNovelInputSchema.safeParse(payload);
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      if (flattened.slug?.[0]) {
        setEditingSlug(true);
      }
      setFieldErrors({
        title: flattened.title?.[0],
        slug: flattened.slug?.[0],
        synopsis: flattened.synopsis?.[0],
        status: flattened.status?.[0],
      });
      return;
    }

    setSaving(true);
    try {
      await updateNovel(novel.id, parsed.data);
      setEditingSlug(false);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 409) {
          setEditingSlug(true);
          setFieldErrors({ slug: "Tên link này đã có tác phẩm khác sử dụng." });
          setApiError("Tên link truyện này đã được sử dụng. Vui lòng chọn tên khác.");
        } else {
          setApiError(`${err.message} (${err.status})`);
        }
      } else {
        setApiError("Không thể lưu thay đổi. Vui lòng thử lại.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCoverUrl(rawUrl: string | null) {
    const normalized = rawUrl && rawUrl.trim().length > 0 ? rawUrl.trim() : null;
    const parsed = updateVolumeInputSchema.safeParse({ coverUrl: normalized });
    if (!parsed.success) {
      setCoverFieldError(
        "Đường dẫn ảnh không hợp lệ (cần bắt đầu bằng http:// hoặc https://).",
      );
      return;
    }

    setSavingCover(true);
    setCoverFieldError(null);
    setApiError(null);
    try {
      if (primaryVolume) {
        await updateVolume(primaryVolume.id, { coverUrl: normalized });
      } else if (normalized) {
        // Automatically create Volume I so first-time authors can set a cover in one step.
        await createVolume({ title: "Tập I", coverUrl: normalized });
      }
      setCoverImageError(false);
      setCoverPopoverOpen(false);
    } catch (err) {
      setCoverFieldError(
        err instanceof ApiClientError
          ? `${err.message} (${err.status})`
          : "Không thể cập nhật ảnh bìa.",
      );
    } finally {
      setSavingCover(false);
    }
  }

  async function handleCopyShareLink() {
    const path = `/novels/${novel.slug}`;
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setApiError("Trình duyệt không cho phép sao chép tự động.");
    }
  }

  const derivedCoverUrl = novel.coverUrl?.trim() ?? "";
  const hasLiveCoverImage = derivedCoverUrl.length > 0 && !coverImageError;

  return (
    <section className="relative rounded-xl border-0 bg-[#F4EAD5] p-6 shadow-[0_12px_30px_rgba(42,8,0,0.14)] sm:p-9">
      {/* Matte archival book paper backdrop clipped cleanly to rounded corners */}
      <div
        aria-hidden="true"
        className="vintage-book-page pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
      />

      <form onSubmit={handleSubmit} className="relative z-10 space-y-7" noValidate>
        {apiError ? (
          <div
            role="alert"
            className="rounded-lg border-0 bg-[#9E2A2B]/10 px-4 py-2.5 text-sm font-medium text-[#9E2A2B]"
          >
            {apiError}
          </div>
        ) : null}

        {/* 2-Column Living Book Jacket Profile */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[180px_1fr]">
          {/* Left Column: Interactive 2:3 Book Cover with Hover Overlay & Tiny Popover */}
          <div
            ref={coverPopoverRef}
            className="relative mx-auto w-full max-w-[180px] md:mx-0"
          >
            <button
              type="button"
              onClick={() => {
                setCoverUrlDraft(novel.coverUrl ?? "");
                setCoverFieldError(null);
                setCoverPopoverOpen((open) => !open);
              }}
              aria-label="Đổi ảnh bìa tác phẩm"
              className="group relative block aspect-[2/3] w-full cursor-pointer overflow-hidden rounded-l-sm rounded-r-lg border-0 bg-transparent p-0 text-left shadow-[0_10px_24px_rgba(42,8,0,0.22)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#775144]"
            >
              {hasLiveCoverImage ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={derivedCoverUrl}
                    alt={title || novel.title}
                    onError={() => setCoverImageError(true)}
                    className="h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/35 via-black/10 to-transparent"
                  />
                </>
              ) : (
                <div className="relative flex h-full w-full flex-col justify-between bg-[#2D5A3D] p-3.5 pl-4 text-[#F2E8D2]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/30 via-black/10 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3 w-px bg-[#F2E8D2]/15"
                  />
                  <div className="relative flex h-full w-full flex-col items-center justify-between rounded-sm border border-[#F2E8D2]/30 px-2.5 py-4 text-center">
                    <span className="font-sans text-[9px] font-semibold uppercase tracking-[0.18em] text-[#F2E8D2]/75">
                      {STATUS_COVER_LABELS[status]}
                    </span>

                    <div className="my-auto space-y-2">
                      <div className="mx-auto h-px w-7 bg-[#F2E8D2]/35" />
                      <p className="line-clamp-4 font-serif text-sm font-bold leading-snug text-[#F2E8D2]">
                        {title.trim() || "Tựa đề tác phẩm"}
                      </p>
                      <div className="mx-auto h-px w-7 bg-[#F2E8D2]/35" />
                    </div>

                    <span className="truncate font-serif text-[10px] italic text-[#F2E8D2]/80">
                      {novel.author.displayName || `@${novel.author.username}`}
                    </span>
                  </div>
                </div>
              )}

              {/* Gentle hover affordance overlay */}
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-[#2A0800]/55 text-[#F2E8D2] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                <Camera aria-hidden="true" className="h-5 w-5" strokeWidth={1.7} />
                <span className="font-sans text-xs font-medium tracking-wide">
                  Đổi ảnh bìa
                </span>
              </span>
            </button>

            {/* Compact borderless cover URL popover */}
            {coverPopoverOpen ? (
              <div className="absolute top-full left-1/2 z-30 mt-2.5 w-64 -translate-x-1/2 rounded-lg border-0 bg-[#FBF8F1] p-3.5 shadow-[0_12px_28px_rgba(42,8,0,0.2)] md:left-0 md:translate-x-0">
                <p className="font-sans text-xs font-semibold text-[#2A0800]">
                  Ảnh bìa tác phẩm
                </p>
                <p className="mt-0.5 font-sans text-[11px] text-[#775144]">
                  {primaryVolume
                    ? `Dán đường dẫn ảnh cho ${primaryVolume.title} (bìa đại diện).`
                    : "Dán đường dẫn ảnh — Tập I sẽ được tạo tự động."}
                </p>
                <input
                  type="url"
                  autoFocus
                  value={coverUrlDraft}
                  onChange={(e) => {
                    setCoverUrlDraft(e.target.value);
                    setCoverFieldError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSaveCoverUrl(coverUrlDraft);
                    }
                  }}
                  placeholder="https://example.com/cover.jpg"
                  className="mt-2.5 block w-full rounded-md border-0 bg-[#F2E8D2]/75 px-3 py-1.5 font-sans text-xs text-[#2A0800] placeholder:text-[#775144]/55 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                />
                {coverFieldError ? (
                  <p className="mt-1.5 text-[11px] font-medium text-[#9E2A2B]">
                    {coverFieldError}
                  </p>
                ) : null}
                <div className="mt-3 flex items-center justify-between gap-2">
                  {derivedCoverUrl ? (
                    <button
                      type="button"
                      disabled={savingCover}
                      onClick={() => void handleSaveCoverUrl(null)}
                      className="cursor-pointer border-0 bg-transparent text-xs font-medium text-[#9E2A2B] hover:underline disabled:opacity-50"
                    >
                      Xóa ảnh
                    </button>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCoverPopoverOpen(false);
                        setCoverFieldError(null);
                      }}
                      className="cursor-pointer border-0 bg-transparent px-2 py-1 text-xs font-medium text-[#775144] hover:text-[#2A0800]"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      disabled={savingCover}
                      onClick={() => void handleSaveCoverUrl(coverUrlDraft)}
                      className="cursor-pointer rounded-md border-0 bg-[#2D5A3D] px-3 py-1 text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_6px_rgba(45,90,61,0.25)] transition hover:bg-[#22452E] disabled:opacity-50"
                    >
                      {savingCover ? "Đang lưu..." : "Lưu bìa"}
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Column: Direct-on-Page Living Book Introduction */}
          <div className="flex min-w-0 flex-col justify-center space-y-4">
            {/* Direct Serif Title Input */}
            <div>
              <div className="group relative flex items-center gap-2">
                <input
                  id="meta-title"
                  type="text"
                  required
                  aria-label="Tên tác phẩm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Đặt tên cho tác phẩm của bạn..."
                  className="-mx-1 w-full rounded border-0 bg-transparent px-1 py-0.5 font-serif text-3xl font-bold tracking-tight text-[#2A0800] placeholder:italic placeholder:text-[#775144]/45 transition-colors hover:bg-[#FBF8F1]/35 focus:bg-[#FBF8F1]/60 focus:outline-none"
                />
                <Feather
                  aria-hidden="true"
                  className="pointer-events-none h-4 w-4 shrink-0 text-[#775144] opacity-0 transition-opacity group-hover:opacity-60 group-focus-within:opacity-0"
                />
              </div>
              {fieldErrors.title ? (
                <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                  {fieldErrors.title}
                </p>
              ) : null}
            </div>

            {/* 1-Tap Friendly Status Segmented Selector + Published Stats */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div
                role="radiogroup"
                aria-label="Trạng thái tác phẩm"
                className="inline-flex flex-wrap items-center rounded-lg border border-[#775144]/25 bg-[#2A0800]/[0.03] p-0.5"
              >
                {statusOptions.map((opt) => {
                  const isActive = status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setStatus(opt.value)}
                      className={`cursor-pointer rounded-md border-0 px-3 py-1 font-sans text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-[#2A0800] text-[#F2E8D2] shadow-xs"
                          : "bg-transparent text-[#775144] hover:text-[#2A0800]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <span className="font-sans text-xs font-medium text-[#775144]/85">
                {novel.totalChapters} chương ·{" "}
                {novel.totalWords.toLocaleString("vi-VN")} từ công khai
              </span>
            </div>

            {/* Direct Auto-Growing Borderless Serif Synopsis */}
            <div>
              <textarea
                ref={synopsisRef}
                id="meta-synopsis"
                rows={4}
                aria-label="Lời giới thiệu tác phẩm"
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Viết vài dòng mở đầu hoặc tóm tắt để độc giả muốn lật trang..."
                className="-mx-2 block w-[calc(100%+1rem)] resize-none overflow-hidden rounded-md border-0 bg-transparent p-2 font-serif text-base leading-relaxed text-[#2A0800]/90 placeholder:italic placeholder:text-[#775144]/65 transition-colors hover:bg-[#FBF8F1]/35 focus:bg-[#FBF8F1]/60 focus:outline-none"
              />
              {fieldErrors.synopsis ? (
                <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                  {fieldErrors.synopsis}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        {/* Discreet Friendly Footer Bar (Share Link + Reader Preview + Conditional Save) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3">
          {/* Left Side: Simple Writer-Friendly Share Actions (Zero technical /novels/ path) */}
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 px-3 py-1.5 font-sans text-xs font-medium transition-colors ${
                  copiedLink
                    ? "bg-[#2D5A3D]/15 text-[#2D5A3D]"
                    : "bg-[#2A0800]/10 text-[#2A0800] hover:bg-[#2A0800]/18"
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Đã chép link</span>
                  </>
                ) : (
                  <>
                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Sao chép link</span>
                  </>
                )}
              </button>

              {editingSlug ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FBF8F1] px-3 py-1.5 ring-2 ring-[#2D5A3D]/25">
                  <Link2
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 text-[#2D5A3D]"
                  />
                  <input
                    type="text"
                    autoFocus
                    aria-label="Tên đường dẫn truyện"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setSlug(novel.slug);
                        setEditingSlug(false);
                        setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                      }
                    }}
                    placeholder="ten-truyen-cua-ban"
                    className="w-36 border-0 bg-transparent font-sans text-xs font-medium text-[#2A0800] placeholder:text-[#775144]/55 focus:outline-none sm:w-44"
                  />
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  if (editingSlug) {
                    setSlug(novel.slug);
                    setEditingSlug(false);
                    setFieldErrors((prev) => ({ ...prev, slug: undefined }));
                  } else {
                    setEditingSlug(true);
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#2A0800]/8 px-3 py-1.5 font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/16"
              >
                <Feather aria-hidden="true" className="h-3.5 w-3.5 text-[#775144]" />
                <span>{editingSlug ? "Hủy" : "Đổi tên link"}</span>
              </button>
            </div>

            {fieldErrors.slug ? (
              <p className="text-xs font-medium text-[#9E2A2B]">{fieldErrors.slug}</p>
            ) : null}
          </div>

          {/* Right Side: Reader Preview + Conditional Save / Calm Saved Indicator */}
          <div className="flex flex-wrap items-center gap-3">
            {novel.status !== "draft" ? (
              <Link
                href={`/novels/${novel.slug}`}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#2A0800]/8 px-3.5 py-2 font-sans text-xs font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
              >
                <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Xem trang độc giả</span>
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </Link>
            ) : null}

            {hasUnsavedChanges ? (
              <button
                type="submit"
                disabled={saving}
                className="cursor-pointer rounded-lg border-0 bg-[#2D5A3D] px-5 py-2 font-sans text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 font-sans text-xs font-medium text-[#2D5A3D]/85">
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Đã lưu</span>
              </span>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
