import Link from "next/link";

export default async function NovelDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <p className="text-xs uppercase tracking-wide text-neutral-500">Novel Detail Skeleton</p>
        <h1 className="mt-1 text-2xl font-bold">{slug}</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Synopsis and volume/chapter directory placeholder.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/novels/${slug}/chapters/chapter-1`}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
          >
            Start Reading (Chapter 1)
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
          >
            Back to Discover
          </Link>
        </div>
      </div>
    </div>
  );
}
