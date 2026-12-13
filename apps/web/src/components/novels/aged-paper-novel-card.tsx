import type { NovelStatus } from "@repo/contracts";
import Link from "next/link";

export interface NovelCardData {
  slug: string;
  title: string;
  status: NovelStatus;
  chapterLabel?: string;
  excerpt: string;
}

export function AgedPaperNovelCard({ novel }: { novel: NovelCardData }) {
  return (
    <Link
      href={`/novels/${novel.slug}`}
      className="aged-paper-card group flex flex-col rounded-xl border-0 p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-[inset_0_0_32px_rgba(42,8,0,0.08),0_16px_32px_rgba(42,8,0,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#775144]"
    >
      {/* Subtle inline SVG fractalNoise paper texture */}
      <div
        aria-hidden="true"
        className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.04]"
      />

      {/* Borderless miniature book page preview built purely with CSS */}
      <div className="relative mb-5">
        {/* Stacked page edge depth illusion */}
        <div
          aria-hidden="true"
          className="mx-2 h-1.5 rounded-t-sm bg-[#E2D5B7]"
        />
        <div className="book-page-frame relative rounded-md px-5 py-4">
          {/* Subtle inner spine crease on left */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-2.5 w-px bg-[#2A0800]/10"
          />

          <p className="truncate text-center font-serif text-[11px] font-bold uppercase tracking-[0.14em] text-[#2A0800]">
            {novel.title}
          </p>

          {/* Delicate centered ornament divider */}
          <div
            aria-hidden="true"
            className="my-2.5 flex items-center justify-center gap-2"
          >
            <span className="h-px w-8 bg-[#775144]/30" />
            <span className="text-[8px] leading-none text-[#775144]/70">◆</span>
            <span className="h-px w-8 bg-[#775144]/30" />
          </div>

          <p className="mb-1.5 text-center font-serif text-[10.5px] font-medium italic tracking-wide text-[#775144]">
            {novel.chapterLabel ?? "Chapter I"}
          </p>

          <p className="line-clamp-5 text-justify font-serif text-[12px] leading-relaxed text-[#2A0800]">
            {novel.excerpt}
          </p>
        </div>
      </div>

      {/* Card title & single ultra-faint hairline footer */}
      <div className="relative mt-auto flex flex-col">
        <h2 className="font-serif text-lg font-bold leading-snug tracking-tight text-[#2A0800] transition-colors group-hover:text-[#775144]">
          {novel.title}
        </h2>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#2A0800]/10 pt-3.5">
          <span className="inline-flex items-center rounded-full bg-[#2A0800]/8 px-3 py-1 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#775144]">
            {novel.status}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border-0 bg-[#A24936] px-3.5 py-1.5 font-sans text-xs font-semibold text-[#F2E8D2] shadow-xs transition group-hover:bg-[#873A2A]">
            <span>Read</span>
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:translate-x-0.5"
            >
              →
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}
