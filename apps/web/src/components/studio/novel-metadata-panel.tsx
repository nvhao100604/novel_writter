"use client";

import {
  updateNovelInputSchema,
  type NovelDetail,
  type NovelStatus,
} from "@repo/contracts";
import { BookOpen, Check, ExternalLink } from "lucide-react";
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
  { value: "draft", label: "Draft (Private)" },
  { value: "ongoing", label: "Ongoing (Public)" },
  { value: "completed", label: "Completed (Public)" },
  { value: "hiatus", label: "Hiatus (Public)" },
];

export function NovelMetadataPanel({ novel }: { novel: NovelDetail }) {
  const { updateNovel } = useNovelMutations();

  const [title, setTitle] = useState(novel.title);
  const [slug, setSlug] = useState(novel.slug);
  const [synopsis, setSynopsis] = useState(novel.synopsis ?? "");
  const [coverUrl, setCoverUrl] = useState(novel.coverUrl ?? "");
  const [status, setStatus] = useState<NovelStatus>(novel.status);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle(novel.title);
    setSlug(novel.slug);
    setSynopsis(novel.synopsis ?? "");
    setCoverUrl(novel.coverUrl ?? "");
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
      setSavedMessage("Novel details saved.");
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 409) {
          setFieldErrors({ slug: err.message });
          setApiError("This slug is already used by another novel.");
        } else {
          setApiError(`${err.message} (${err.status})`);
        }
      } else {
        setApiError("Unable to save changes. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="aged-paper-card rounded-xl p-6 sm:p-7">
      <div
        aria-hidden="true"
        className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
      />

      <div className="relative space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2A0800]/10 pb-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#2A0800]">
              Novel Metadata
            </h2>
            <p className="mt-1 text-xs text-[#775144]">
              {novel.totalChapters} published{" "}
              {novel.totalChapters === 1 ? "chapter" : "chapters"} ·{" "}
              {novel.totalWords.toLocaleString()} published words
            </p>
          </div>

          {novel.status !== "draft" ? (
            <Link
              href={`/novels/${novel.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#2A0800]/8 px-3 py-1.5 font-sans text-xs font-semibold text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800]"
            >
              <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Public Page</span>
              <ExternalLink aria-hidden="true" className="h-3 w-3" />
            </Link>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#2A0800]/8 px-3 py-1 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#775144]">
              Private Draft
            </span>
          )}
        </div>

        {apiError ? (
          <div
            role="alert"
            className="rounded-lg bg-red-900/10 px-4 py-2.5 text-sm font-medium text-red-900"
          >
            {apiError}
          </div>
        ) : null}

        {savedMessage ? (
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#2A0800]/8 px-3.5 py-2 text-xs font-semibold text-[#2A0800]">
            <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#775144]" />
            <span>{savedMessage}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="meta-title"
                className="block text-xs font-semibold uppercase tracking-wider text-[#775144]"
              >
                Title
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
                className="mt-1.5 block w-full rounded-lg bg-[#EADEC4]/80 px-3.5 py-2 font-serif text-sm text-[#2A0800] focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
              />
              {fieldErrors.title ? (
                <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.title}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="meta-status"
                className="block text-xs font-semibold uppercase tracking-wider text-[#775144]"
              >
                Status
              </label>
              <select
                id="meta-status"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as NovelStatus);
                  setSavedMessage(null);
                }}
                className="mt-1.5 block w-full rounded-lg bg-[#EADEC4]/80 px-3.5 py-2 text-sm text-[#2A0800] focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="meta-slug"
                className="block text-xs font-semibold uppercase tracking-wider text-[#775144]"
              >
                Slug
              </label>
              <input
                id="meta-slug"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSavedMessage(null);
                }}
                className="mt-1.5 block w-full rounded-lg bg-[#EADEC4]/80 px-3.5 py-2 font-mono text-xs text-[#2A0800] focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
              />
              {fieldErrors.slug ? (
                <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.slug}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="meta-cover"
                className="block text-xs font-semibold uppercase tracking-wider text-[#775144]"
              >
                Cover URL
              </label>
              <input
                id="meta-cover"
                type="url"
                value={coverUrl}
                onChange={(e) => {
                  setCoverUrl(e.target.value);
                  setSavedMessage(null);
                }}
                placeholder="https://example.com/cover.jpg"
                className="mt-1.5 block w-full rounded-lg bg-[#EADEC4]/80 px-3.5 py-2 text-sm text-[#2A0800] placeholder:text-[#775144]/60 focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
              />
              {fieldErrors.coverUrl ? (
                <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.coverUrl}</p>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="meta-synopsis"
              className="block text-xs font-semibold uppercase tracking-wider text-[#775144]"
            >
              Synopsis
            </label>
            <textarea
              id="meta-synopsis"
              rows={3}
              value={synopsis}
              onChange={(e) => {
                setSynopsis(e.target.value);
                setSavedMessage(null);
              }}
              placeholder="Write a concise description for readers..."
              className="mt-1.5 block w-full rounded-lg bg-[#EADEC4]/80 px-3.5 py-2 font-serif text-sm leading-relaxed text-[#2A0800] placeholder:text-[#775144]/60 focus:bg-[#FAF5E8] focus:outline-none focus:ring-2 focus:ring-[#775144]/40"
            />
            {fieldErrors.synopsis ? (
              <p className="mt-1 text-xs font-medium text-red-900">{fieldErrors.synopsis}</p>
            ) : null}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[#775144] px-4 py-2 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
