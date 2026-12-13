"use client";

import type { NovelItem, NovelStatus } from "@repo/contracts";
import { BookOpen, Feather, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useNovelMutations, useStudioNovels } from "@/hooks";
import { ApiClientError } from "@/lib/api-client";

const STATUS_FILTERS: Array<{ value: NovelStatus | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "hiatus", label: "Hiatus" },
];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function StudioDashboardPage() {
  const [statusFilter, setStatusFilter] = useState<NovelStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const query = {
    page,
    limit: 12,
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  };

  const { data, error, isLoading, mutate } = useStudioNovels(query);
  const { deleteNovel } = useNovelMutations();

  async function handleConfirmDelete(novel: NovelItem) {
    setDeletingId(novel.id);
    setDeleteError(null);
    try {
      await deleteNovel(novel.id, novel.slug);
      setConfirmDeleteId(null);
    } catch (err) {
      setDeleteError(
        err instanceof ApiClientError
          ? `${err.message} (${err.status})`
          : "Unable to delete novel. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const novels = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2A0800]/12 pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#2A0800]">
            Your Manuscripts
          </h1>
          <p className="mt-2 max-w-xl font-sans text-sm font-medium leading-relaxed text-[#2A0800]/75">
            Create, organize volumes, and draft chapters for your novels in one archival
            workspace.
          </p>
        </div>

        <Link
          href="/studio/novels/new"
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#2D5A3D] px-5 py-2.5 font-sans text-sm font-medium text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.28)] transition-all hover:bg-[#22452E] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A0800]"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          <span>New Novel</span>
        </Link>
      </div>

      {/* Status Tab Selector (borders preserved intentionally on tab controls) */}
      <div
        role="tablist"
        aria-label="Filter novels by status"
        className="flex flex-wrap items-center gap-1 border-b border-[#2A0800]/15"
      >
        {STATUS_FILTERS.map((filter) => {
          const isActive = statusFilter === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setStatusFilter(filter.value);
                setPage(1);
              }}
              className={`-mb-px cursor-pointer border-b-2 px-4 py-2 font-sans text-xs font-semibold uppercase tracking-wider transition-colors ${
                isActive
                  ? "border-[#2A0800] text-[#2A0800]"
                  : "border-transparent text-[#2A0800]/65 hover:border-[#2A0800]/30 hover:text-[#2A0800]"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {deleteError ? (
        <div
          role="alert"
          className="aged-paper-card rounded-xl px-5 py-3.5 text-sm font-medium text-red-900"
        >
          {deleteError}
        </div>
      ) : null}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="aged-paper-card rounded-xl p-6 space-y-4">
              <div className="h-5 w-3/4 rounded bg-[#2A0800]/10" />
              <div className="h-3.5 w-1/2 rounded bg-[#2A0800]/8" />
              <div className="h-14 w-full rounded bg-[#2A0800]/6" />
              <div className="flex justify-between pt-3 border-t border-[#2A0800]/10">
                <div className="h-6 w-20 rounded-full bg-[#2A0800]/8" />
                <div className="h-8 w-24 rounded-md bg-[#2A0800]/10" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        /* Error State */
        <div className="aged-paper-card rounded-xl p-8 text-center">
          <p className="font-serif text-lg font-bold text-[#2A0800]">
            Unable to load your novels
          </p>
          <p className="mt-1.5 text-sm text-[#775144]">
            {error instanceof ApiClientError
              ? `${error.message} (${error.status})`
              : "Please check your connection and try again."}
          </p>
          <button
            type="button"
            onClick={() => void mutate()}
            className="mt-5 cursor-pointer rounded-lg border-0 bg-[#2D5A3D] px-4 py-2 text-xs font-semibold text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition hover:bg-[#22452E]"
          >
            Retry
          </button>
        </div>
      ) : novels.length === 0 ? (
        /* Empty State */
        <div className="aged-paper-card rounded-xl px-8 py-12 text-center">
          <div
            aria-hidden="true"
            className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
          />
          <div className="relative mx-auto max-w-md space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#2A0800]/8 text-[#775144]">
              <Feather aria-hidden="true" className="h-6 w-6" strokeWidth={1.7} />
            </div>
            <h2 className="font-serif text-xl font-bold text-[#2A0800]">
              {statusFilter === "all"
                ? "Start your first novel"
                : `No ${statusFilter} novels yet`}
            </h2>
            <p className="text-sm leading-relaxed text-[#775144]">
              {statusFilter === "all"
                ? "Every great story begins with a single title page. Create your first manuscript to organize volumes and draft chapters."
                : "You don't have any novels in this status yet. Switch filters or start a new manuscript."}
            </p>
            <div className="pt-2">
              <Link
                href="/studio/novels/new"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-0 bg-[#2D5A3D] px-5 py-2.5 text-sm font-semibold text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition hover:bg-[#22452E]"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                <span>Create First Novel</span>
              </Link>
            </div>
          </div>
        </div>
      ) : (
        /* Novels Grid */
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {novels.map((novel) => {
            const isConfirming = confirmDeleteId === novel.id;
            const isDeleting = deletingId === novel.id;

            return (
              <article
                key={novel.id}
                className="aged-paper-card flex flex-col rounded-xl p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[inset_0_0_32px_rgba(42,8,0,0.08),0_14px_28px_rgba(42,8,0,0.16)]"
              >
                <div
                  aria-hidden="true"
                  className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
                />

                <div className="relative flex items-start justify-between gap-3">
                  <span className="inline-flex items-center rounded-full bg-[#2A0800]/8 px-3 py-1 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#775144]">
                    {novel.status}
                  </span>
                  <span className="font-sans text-[11px] text-[#775144]">
                    Updated {formatDate(novel.updatedAt)}
                  </span>
                </div>

                <div className="relative mt-4 flex-1 space-y-2">
                  <h2 className="font-serif text-xl font-bold leading-snug tracking-tight text-[#2A0800]">
                    <Link
                      href={`/studio/novels/${novel.id}`}
                      className="transition hover:text-[#775144]"
                    >
                      {novel.title}
                    </Link>
                  </h2>
                  <p className="truncate font-mono text-xs text-[#775144]">
                    /novels/{novel.slug}
                  </p>
                  <p className="line-clamp-3 pt-1 font-serif text-sm leading-relaxed text-[#2A0800]/85">
                    {novel.synopsis?.trim() || "No synopsis added yet."}
                  </p>
                </div>

                {/* Footer Actions */}
                <div className="relative mt-5 border-t border-[#2A0800]/10 pt-3.5">
                  {isConfirming ? (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-[#2A0800]">
                        Delete this novel and all its chapters?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleConfirmDelete(novel)}
                          disabled={isDeleting}
                          className="cursor-pointer rounded-md bg-[#9E2A2B] px-3 py-1.5 text-xs font-semibold text-[#FBF8F1] transition-colors hover:bg-[#7f2021] disabled:opacity-50"
                        >
                          {isDeleting ? "Deleting..." : "Confirm Delete"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                          className="rounded-md bg-[#2A0800]/8 px-3 py-1.5 text-xs font-medium text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/studio/novels/${novel.id}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#A24936] px-3.5 py-1.5 font-sans text-xs font-semibold text-[#F2E8D2] shadow-xs transition-colors hover:bg-[#873A2A]"
                      >
                        <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Manage</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setConfirmDeleteId(novel.id);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 font-sans text-xs font-medium text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B] hover:text-[#FBF8F1]"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 ? (
        <div className="flex items-center justify-between pt-2">
          <span className="font-sans text-xs font-medium text-[#2A0800]/75">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} novels)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md bg-[#F2E8D2] px-3 py-1.5 text-xs font-semibold text-[#2A0800] shadow-xs transition hover:bg-[#EADEC4] disabled:opacity-45"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md bg-[#F2E8D2] px-3 py-1.5 text-xs font-semibold text-[#2A0800] shadow-xs transition hover:bg-[#EADEC4] disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
