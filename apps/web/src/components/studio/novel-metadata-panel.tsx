"use client";

import {
  updateNovelInputSchema,
  type NovelDetail,
  type NovelStatus,
} from "@repo/contracts";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useNovelMutations } from "@/hooks";
import { ApiClientError } from "@/lib/api-client";

interface FieldErrors {
  title?: string;
  slug?: string;
  synopsis?: string;
  coverUrl?: string;
  status?: string;
}

const STATUS_OPTIONS: Array<{ value: NovelStatus; label: string }> = [
  { value: "draft", label: "Bản nháp (Riêng tư)" },
  { value: "ongoing", label: "Đang sáng tác (Công khai)" },
  { value: "completed", label: "Hoàn thành (Công khai)" },
  { value: "hiatus", label: "Tạm ngưng (Công khai)" },
];

const STATUS_LABELS: Record<NovelStatus, string> = {
  draft: "Bản nháp",
  ongoing: "Đang sáng tác",
  completed: "Hoàn thành",
  hiatus: "Tạm ngưng",
};

export function NovelMetadataPanel({ novel }: { novel: NovelDetail }) {
  const { updateNovel } = useNovelMutations();

  const [title, setTitle] = useState(novel.title);
  const [slug, setSlug] = useState(novel.slug);
  const [synopsis, setSynopsis] = useState(novel.synopsis ?? "");
  const [coverUrl, setCoverUrl] = useState(novel.coverUrl ?? "");
  const [coverImageError, setCoverImageError] = useState(false);
  const [status, setStatus] = useState<NovelStatus>(novel.status);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle(novel.title);
    setSlug(novel.slug);
    setSynopsis(novel.synopsis ?? "");
    setCoverUrl(novel.coverUrl ?? "");
    setCoverImageError(false);
    setStatus(novel.status);
  }, [novel.id, novel.title, novel.slug, novel.synopsis, novel.coverUrl, novel.status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setApiError(null);
    setSavedMessage(null);

    const payload = {
      title,
      slug: slug.trim() !== novel.slug ? slug.trim() : undefined,
      synopsis: synopsis.trim().length > 0 ? synopsis.trim() : null,
      coverUrl: coverUrl.trim().length > 0 ? coverUrl.trim() : null,
      status,
    };

    const parsed = updateNovelInputSchema.safeParse(payload);
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      if (flattened.slug?.[0]) {
        setShowAdvanced(true);
      }
      setFieldErrors({
        title: flattened.title?.[0],
        slug: flattened.slug?.[0],
        synopsis: flattened.synopsis?.[0],
        coverUrl: flattened.coverUrl?.[0],
        status: flattened.status?.[0],
      });
      return;
    }

    setSaving(true);
    try {
      await updateNovel(novel.id, parsed.data);
      setSavedMessage("Đã lưu thông tin tác phẩm.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 409) {
          setShowAdvanced(true);
          setFieldErrors({ slug: err.message });
          setApiError("Đường dẫn (slug) này đã được sử dụng cho một tác phẩm khác.");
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

  const trimmedCoverUrl = coverUrl.trim();
  const hasLiveCoverImage = trimmedCoverUrl.length > 0 && !coverImageError;

  return (
    <section className="aged-paper-card rounded-xl p-6 sm:p-8">
      <div
        aria-hidden="true"
        className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
      />

      <div className="relative space-y-6">
        {/* Card Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2A0800]/12 pb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#2A0800]">
              Bìa &amp; Giới thiệu tác phẩm
            </h2>
            <p className="mt-1 text-xs font-medium text-[#775144]">
              {novel.totalChapters} chương đã xuất bản ·{" "}
              {novel.totalWords.toLocaleString()} từ công khai
            </p>
          </div>

          {novel.status !== "draft" ? (
            <Link
              href={`/novels/${novel.slug}`}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#2A0800]/8 px-3.5 py-2 font-sans text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
            >
              <BookOpen aria-hidden="true" className="h-4 w-4" />
              <span>Xem trang độc giả</span>
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#2A0800]/8 px-3 py-1 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#775144]">
              Bản nháp riêng tư
            </span>
          )}
        </div>

        {apiError ? (
          <div
            role="alert"
            className="rounded-lg border-0 bg-[#9E2A2B]/10 px-4 py-2.5 text-sm font-medium text-[#9E2A2B]"
          >
            {apiError}
          </div>
        ) : null}

        {savedMessage ? (
          <div className="inline-flex items-center gap-1.5 rounded-lg border-0 bg-[#2D5A3D]/12 px-3.5 py-2 text-xs font-semibold text-[#2D5A3D]">
            <Check aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{savedMessage}</span>
          </div>
        ) : null}

        {/* 2-Column Body: Live 2:3 Book Cover Preview + Crisp Ivory Form Fields */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[200px_1fr]">
          {/* Left Column: Live Book Cover Preview */}
          <div className="mx-auto w-full max-w-[200px] space-y-2.5 lg:mx-0">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-l-sm rounded-r-lg shadow-[0_10px_24px_rgba(42,8,0,0.22)]">
              {hasLiveCoverImage ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={trimmedCoverUrl}
                    alt={title || novel.title}
                    onError={() => setCoverImageError(true)}
                    className="h-full w-full object-cover"
                  />
                  {/* Left spine crease shadow overlay on custom cover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/35 via-black/10 to-transparent"
                  />
                </>
              ) : (
                <div className="relative flex h-full w-full flex-col justify-between bg-[#2D5A3D] p-4 pl-5 text-[#F2E8D2]">
                  {/* Left spine crease & subtle cloth sheen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/30 via-black/10 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3.5 w-px bg-[#F2E8D2]/15"
                  />
                  {/* Inner thin cream literary frame */}
                  <div className="relative flex h-full w-full flex-col items-center justify-between rounded-sm border border-[#F2E8D2]/30 px-3 py-5 text-center">
                    <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F2E8D2]/75">
                      {STATUS_LABELS[status]}
                    </span>

                    <div className="my-auto space-y-2.5">
                      <div className="mx-auto h-px w-8 bg-[#F2E8D2]/35" />
                      <p className="line-clamp-4 font-serif text-base font-bold leading-snug text-[#F2E8D2]">
                        {title.trim() || "Tựa đề tác phẩm"}
                      </p>
                      <div className="mx-auto h-px w-8 bg-[#F2E8D2]/35" />
                    </div>

                    <span className="truncate font-serif text-[11px] italic text-[#F2E8D2]/80">
                      {novel.author.displayName || `@${novel.author.username}`}
                    </span>
                  </div>
                </div>
              )}
            </div>
            <p className="text-center font-sans text-[11px] font-medium text-[#775144]">
              Xem trước bìa sách
            </p>
          </div>

          {/* Right Column: Form Fields */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="meta-title"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2A0800]/80"
                >
                  Tên tác phẩm
                </label>
                <input
                  id="meta-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setSavedMessage(null);
                  }}
                  className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 font-serif text-sm text-[#2A0800] placeholder:text-[#775144]/55 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                />
                {fieldErrors.title ? (
                  <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                    {fieldErrors.title}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="meta-status"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#2A0800]/80"
                >
                  Trạng thái xuất bản
                </label>
                <select
                  id="meta-status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as NovelStatus);
                    setSavedMessage(null);
                  }}
                  className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.status ? (
                  <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                    {fieldErrors.status}
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label
                htmlFor="meta-synopsis"
                className="block text-xs font-semibold uppercase tracking-wider text-[#2A0800]/80"
              >
                Lời giới thiệu
              </label>
              <textarea
                id="meta-synopsis"
                rows={4}
                value={synopsis}
                onChange={(e) => {
                  setSynopsis(e.target.value);
                  setSavedMessage(null);
                }}
                placeholder="Viết vài dòng tóm tắt hoặc trích đoạn mở đầu cho độc giả..."
                className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 font-serif text-sm leading-relaxed text-[#2A0800] placeholder:text-[#775144]/55 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
              />
              {fieldErrors.synopsis ? (
                <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                  {fieldErrors.synopsis}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="meta-cover"
                className="block text-xs font-semibold uppercase tracking-wider text-[#2A0800]/80"
              >
                Ảnh bìa (URL)
              </label>
              <input
                id="meta-cover"
                type="url"
                value={coverUrl}
                onChange={(e) => {
                  setCoverUrl(e.target.value);
                  setCoverImageError(false);
                  setSavedMessage(null);
                }}
                placeholder="https://example.com/cover.jpg"
                className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] placeholder:text-[#775144]/55 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
              />
              {fieldErrors.coverUrl ? (
                <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                  {fieldErrors.coverUrl}
                </p>
              ) : coverImageError && trimmedCoverUrl ? (
                <p className="mt-1 text-xs font-medium text-[#775144]">
                  Không tải được ảnh từ URL này — đang hiển thị bìa vải mặc định.
                </p>
              ) : null}
            </div>

            {/* Collapsible Advanced Toggle & Primary Action Bar */}
            <div className="space-y-4 border-t border-[#2A0800]/10 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-0 bg-[#2A0800]/8 px-3 py-1.5 font-sans text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
                >
                  {showAdvanced ? (
                    <ChevronDown aria-hidden="true" className="h-4 w-4 text-[#775144]" />
                  ) : (
                    <ChevronRight aria-hidden="true" className="h-4 w-4 text-[#775144]" />
                  )}
                  <span>Tùy chọn nâng cao</span>
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-lg border-0 bg-[#2D5A3D] px-5 py-2.5 font-sans text-sm font-medium text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>

              {showAdvanced ? (
                <div className="rounded-lg border-0 bg-[#EADEC4]/60 p-4">
                  <label
                    htmlFor="meta-slug"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#2A0800]/80"
                  >
                    Đường dẫn tĩnh (Slug)
                  </label>
                  <input
                    id="meta-slug"
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setSavedMessage(null);
                    }}
                    className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2 font-mono text-xs text-[#2A0800] focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                  />
                  {fieldErrors.slug ? (
                    <p className="mt-1 text-xs font-medium text-[#9E2A2B]">
                      {fieldErrors.slug}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#775144]">
                      Đường dẫn công khai: <span className="font-mono">/novels/{slug}</span>
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
