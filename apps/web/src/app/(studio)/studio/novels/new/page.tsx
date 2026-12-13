"use client";

import { createNovelInputSchema, type NovelStatus } from "@repo/contracts";
import { ArrowLeft, Feather } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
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
  { value: "draft", label: "Draft (Private in Studio)" },
  { value: "ongoing", label: "Ongoing (Public)" },
  { value: "completed", label: "Completed (Public)" },
  { value: "hiatus", label: "Hiatus (Public)" },
];

export default function NewNovelPage() {
  const router = useRouter();
  const { createNovel } = useNovelMutations();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [status, setStatus] = useState<NovelStatus>("draft");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setApiError(null);

    const payload = {
      title,
      slug: slug.trim().length > 0 ? slug.trim() : undefined,
      synopsis: synopsis.trim().length > 0 ? synopsis.trim() : null,
      coverUrl: coverUrl.trim().length > 0 ? coverUrl.trim() : null,
      status,
    };

    const parsed = createNovelInputSchema.safeParse(payload);
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        title: flattened.title?.[0],
        slug: flattened.slug?.[0],
        synopsis: flattened.synopsis?.[0],
        coverUrl: flattened.coverUrl?.[0],
        status: flattened.status?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      const result = await createNovel(parsed.data);
      router.push(`/studio/novels/${result.novel.id}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setApiError(`${err.message} (${err.status})`);
      } else {
        setApiError("Unable to create novel. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/studio"
        className="inline-flex items-center gap-1.5 rounded-full bg-[#2A0800]/10 px-3.5 py-1.5 font-sans text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/18"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        <span>Back to Studio Dashboard</span>
      </Link>

      <div className="aged-paper-card rounded-xl p-7 sm:p-8">
        <div
          aria-hidden="true"
          className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
        />

        <div className="relative">
          <div className="flex items-center gap-2.5">
            <Feather aria-hidden="true" className="h-5 w-5 text-[#775144]" strokeWidth={1.85} />
            <h1 className="font-serif text-2xl font-bold tracking-tight text-[#2A0800]">
              Create New Novel
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[#775144]">
            Set up your manuscript details. You can organize volumes and write chapters right
            after creating it.
          </p>

          {apiError ? (
            <div
              role="alert"
              className="mt-5 rounded-lg bg-red-900/10 px-4 py-3 text-sm font-medium text-red-900"
            >
              {apiError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label
                htmlFor="novel-title"
                className="block text-sm font-semibold text-[#2A0800]"
              >
                Title
              </label>
              <input
                id="novel-title"
                name="title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., The Quiet Harbor"
                className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 font-serif text-sm text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
              />
              {fieldErrors.title ? (
                <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.title}</p>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="novel-slug"
                  className="block text-sm font-semibold text-[#2A0800]"
                >
                  Slug <span className="font-normal text-[#775144]">(optional)</span>
                </label>
                <input
                  id="novel-slug"
                  name="slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-generated-from-title"
                  className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 font-mono text-xs text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                />
                {fieldErrors.slug ? (
                  <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.slug}</p>
                ) : (
                  <p className="mt-1 text-xs text-[#775144]">
                    Leave blank to auto-generate a clean URL slug.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="novel-status"
                  className="block text-sm font-semibold text-[#2A0800]"
                >
                  Status
                </label>
                <select
                  id="novel-status"
                  name="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as NovelStatus)}
                  className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.status ? (
                  <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.status}</p>
                ) : null}
              </div>
            </div>

            <div>
              <label
                htmlFor="novel-synopsis"
                className="block text-sm font-semibold text-[#2A0800]"
              >
                Synopsis <span className="font-normal text-[#775144]">(optional)</span>
              </label>
              <textarea
                id="novel-synopsis"
                name="synopsis"
                rows={4}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                placeholder="Write a brief summary or opening hook for readers..."
                className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 font-serif text-sm leading-relaxed text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
              />
              {fieldErrors.synopsis ? (
                <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.synopsis}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="novel-cover-url"
                className="block text-sm font-semibold text-[#2A0800]"
              >
                Cover URL <span className="font-normal text-[#775144]">(optional)</span>
              </label>
              <input
                id="novel-cover-url"
                name="coverUrl"
                type="url"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://example.com/cover.jpg"
                className="mt-1.5 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
              />
              {fieldErrors.coverUrl ? (
                <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.coverUrl}</p>
              ) : null}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#2A0800]/10 pt-5">
              <Link
                href="/studio"
                className="rounded-lg border-0 bg-[#2A0800]/8 px-4 py-2 text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/15"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-0 bg-[#2D5A3D] px-5 py-2.5 text-sm font-medium text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition-all hover:bg-[#22452E] active:translate-y-px disabled:opacity-50"
              >
                <Feather aria-hidden="true" className="h-4 w-4" />
                <span>{submitting ? "Creating..." : "Create Novel"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
