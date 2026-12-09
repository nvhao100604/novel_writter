import Link from "next/link";

export default function StudioDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Author Studio</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage novels, volumes, and chapters from this workspace skeleton.
          </p>
        </div>
        <Link
          href="/studio/novels/new"
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Create Novel
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="font-semibold">My Novels</h2>
          <p className="mt-1 text-sm text-neutral-500">Placeholder list for author novels.</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="font-semibold">Recent Drafts</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Jump straight into the{" "}
            <Link href="/studio/editor" className="underline">
              chapter editor
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
