import Link from "next/link";

export default function NewNovelPage() {
  return (
    <div className="max-w-xl space-y-6 rounded-xl border border-neutral-200 bg-white p-6">
      <div>
        <h1 className="text-xl font-bold">Create New Novel</h1>
        <p className="mt-1 text-sm text-neutral-600">Skeleton form placeholder.</p>
      </div>
      <div className="space-y-3">
        <div className="h-10 rounded-lg bg-neutral-100" />
        <div className="h-24 rounded-lg bg-neutral-100" />
      </div>
      <div className="flex gap-3">
        <Link
          href="/studio"
          className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
        >
          Cancel
        </Link>
        <Link
          href="/studio/editor"
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Open Editor Skeleton
        </Link>
      </div>
    </div>
  );
}
