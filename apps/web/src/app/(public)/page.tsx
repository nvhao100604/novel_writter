import type { NovelStatus } from "@repo/contracts";
import Link from "next/link";

const PLACEHOLDER_NOVELS: Array<{ slug: string; title: string; status: NovelStatus }> = [
  { slug: "the-quiet-harbor", title: "The Quiet Harbor", status: "ongoing" },
  { slug: "chronicles-of-ash", title: "Chronicles of Ash", status: "completed" },
  { slug: "paper-lanterns", title: "Paper Lanterns", status: "draft" },
];

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Discover Novels</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Public catalog skeleton. Select a novel to preview its detail and reader routes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {PLACEHOLDER_NOVELS.map((novel) => (
          <Link
            key={novel.slug}
            href={`/novels/${novel.slug}`}
            className="block rounded-xl border border-neutral-200 bg-white p-5 transition hover:border-neutral-400"
          >
            <div className="mb-3 h-28 rounded-lg bg-neutral-100" />
            <h2 className="font-semibold text-neutral-900">{novel.title}</h2>
            <p className="mt-1 text-xs uppercase tracking-wide text-neutral-500">
              Status: {novel.status}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
