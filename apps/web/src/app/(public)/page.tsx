"use client";

import {
  AgedPaperNovelCard,
  type NovelCardData,
} from "@/components/novels/aged-paper-novel-card";
import { usePublicNovels } from "@/hooks";

const CURATED_SAMPLE_NOVELS: NovelCardData[] = [
  {
    slug: "the-quiet-harbor",
    title: "The Quiet Harbor",
    status: "ongoing",
    chapterLabel: "Chapter I — Salt & Fog",
    excerpt:
      "At dusk the tide crept beneath the cedar pilings, carrying the faint chime of harbor bells across the water. Mara folded the weathered letter twice, listening to the gulls circle above the lantern-lit quay before stepping onto the damp cobblestones.",
  },
  {
    slug: "chronicles-of-ash",
    title: "Chronicles of Ash",
    status: "completed",
    chapterLabel: "Chapter I — Embers of the Archive",
    excerpt:
      "When the brass observatory fell silent, only the ink-stained ledgers survived beneath the vaulted floor. Each margin held a careful annotation left by an archivist who knew the winter would last far longer than the king's decree.",
  },
  {
    slug: "paper-lanterns",
    title: "Paper Lanterns",
    status: "draft",
    chapterLabel: "Chapter I — The Courtyard",
    excerpt:
      "Warm light spilled through oiled mulberry paper as the evening breeze stirred the bamboo eaves. Along the stone veranda, three teacups cooled beside an unfinished manuscript whose ink had barely dried before the rain began.",
  },
];

export default function HomePage() {
  const { data, isLoading } = usePublicNovels({ page: 1, limit: 12 });

  const novels: NovelCardData[] =
    data && data.items.length > 0
      ? data.items.map((item) => ({
          slug: item.slug,
          title: item.title,
          status: item.status,
          chapterLabel: "Chapter I",
          excerpt:
            item.synopsis?.trim() ||
            "Open this volume to begin reading the latest published chapters in the reader.",
        }))
      : CURATED_SAMPLE_NOVELS;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#2A0800]/12 pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#2A0800]">
            Discover Novels
          </h1>
          <p className="mt-2 max-w-xl font-sans text-sm font-medium leading-relaxed text-[#2A0800]/75">
            Browse stories set on warm archival paper. Select any volume below to inspect
            its chapters and step into a quiet, distraction-free reader.
          </p>
        </div>

        {isLoading ? (
          <span className="font-sans text-xs font-medium text-[#2A0800]/75">
            Loading catalog...
          </span>
        ) : null}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {novels.map((novel) => (
          <AgedPaperNovelCard key={novel.slug} novel={novel} />
        ))}
      </div>
    </div>
  );
}
