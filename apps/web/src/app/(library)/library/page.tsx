import type { BookshelfStatus } from "@repo/contracts";
import Link from "next/link";

const BOOKSHELF_TABS: BookshelfStatus[] = ["reading", "plan_to_read", "completed", "dropped"];

export default function LibraryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Library</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Bookshelves and reading progress skeleton.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {BOOKSHELF_TABS.map((status) => (
          <span
            key={status}
            className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700"
          >
            {status}
          </span>
        ))}
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        <p>No novels saved yet.</p>
        <Link href="/" className="mt-3 inline-block font-medium text-neutral-900 underline">
          Browse Discover &rarr;
        </Link>
      </div>
    </div>
  );
}
