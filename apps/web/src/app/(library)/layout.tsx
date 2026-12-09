import type { ReactNode } from "react";

export default function LibraryLayout({ children }: { children: ReactNode }) {
  return (
    <section className="space-y-6">
      <div className="rounded-lg border border-dashed border-neutral-300 bg-white px-4 py-2 text-xs text-neutral-500">
        Route Group: <code className="font-mono text-neutral-800">(library)</code>
      </div>
      {children}
    </section>
  );
}
