import Link from "next/link";
import type { ReactNode } from "react";

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#775144]/30 bg-[#F2E8D2] px-5 py-3 text-xs shadow-[0_6px_18px_rgba(85,80,92,0.1)]">
        <span className="font-serif text-sm font-semibold text-[#2A0800]">
          Author Studio
        </span>
        <div className="flex items-center gap-5 font-medium text-[#775144]">
          <Link href="/studio" className="transition hover:text-[#775144]">
            Dashboard
          </Link>
          <Link href="/studio/novels/new" className="transition hover:text-[#775144]">
            New Novel
          </Link>
          <Link href="/studio/editor" className="transition hover:text-[#775144]">
            Chapter Editor
          </Link>
        </div>
      </div>
      {children}
    </section>
  );
}
