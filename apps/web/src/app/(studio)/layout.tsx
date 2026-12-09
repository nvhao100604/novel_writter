import Link from "next/link";
import type { ReactNode } from "react";

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-2 text-xs text-neutral-500">
        <span>
          Route Group: <code className="font-mono text-neutral-800">(studio)</code>
        </span>
        <div className="flex items-center gap-4 text-neutral-700">
          <Link href="/studio" className="hover:underline">
            Dashboard
          </Link>
          <Link href="/studio/novels/new" className="hover:underline">
            New Novel
          </Link>
          <Link href="/studio/editor" className="hover:underline">
            Chapter Editor
          </Link>
        </div>
      </div>
      {children}
    </section>
  );
}
