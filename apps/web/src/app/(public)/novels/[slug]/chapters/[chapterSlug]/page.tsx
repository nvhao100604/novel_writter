import Link from "next/link";

export default async function ChapterReaderPage({
  params,
}: {
  params: Promise<{ slug: string; chapterSlug: string }>;
}) {
  const { slug, chapterSlug } = await params;

  return (
    <article className="mx-auto max-w-2xl space-y-6 rounded-xl border border-neutral-200 bg-white p-8">
      <header className="border-b border-neutral-200 pb-4">
        <p className="text-xs uppercase tracking-wide text-neutral-500">
          Reader Skeleton · {slug}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{chapterSlug}</h1>
      </header>

      <div className="space-y-4">
        <div className="h-4 w-full rounded bg-neutral-100" />
        <div className="h-4 w-11/12 rounded bg-neutral-100" />
        <div className="h-4 w-5/6 rounded bg-neutral-100" />
        <div className="h-4 w-full rounded bg-neutral-100" />
      </div>

      <footer className="flex items-center justify-between border-t border-neutral-200 pt-4 text-sm">
        <Link href={`/novels/${slug}`} className="text-neutral-600 hover:text-neutral-900">
          &larr; Table of Contents
        </Link>
        <Link href="/library" className="text-neutral-600 hover:text-neutral-900">
          Go to Library &rarr;
        </Link>
      </footer>
    </article>
  );
}
