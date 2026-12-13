"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { NovelMetadataPanel } from "@/components/studio/novel-metadata-panel";
import { VolumesChaptersOrganizer } from "@/components/studio/volumes-chapters-organizer";
import { useStudioNovel } from "@/hooks";
import { ApiClientError } from "@/lib/api-client";

export default function StudioNovelDetailPage() {
  const params = useParams<{ novelId: string }>();
  const novelId = params?.novelId;

  const { data, error, isLoading, mutate } = useStudioNovel(novelId);
  const novel = data?.novel;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-4 w-36 rounded bg-[#2A0800]/15" />
        <div className="aged-paper-card rounded-xl p-7 space-y-4">
          <div className="h-6 w-56 rounded bg-[#2A0800]/10" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-10 rounded bg-[#2A0800]/8" />
            <div className="h-10 rounded bg-[#2A0800]/8" />
          </div>
          <div className="h-24 rounded bg-[#2A0800]/6" />
        </div>
      </div>
    );
  }

  if (error || !novel || !novelId) {
    const status = error instanceof ApiClientError ? error.status : null;
    const message =
      status === 403
        ? "You do not have permission to manage this novel."
        : status === 404
          ? "This novel could not be found."
          : error instanceof ApiClientError
            ? `${error.message} (${error.status})`
            : "Unable to load novel details.";

    return (
      <div className="space-y-5">
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#2A0800]/10 px-3.5 py-1.5 font-sans text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/18"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Quay lại Author Studio</span>
        </Link>

        <div className="aged-paper-card rounded-xl p-8 text-center space-y-3">
          <h1 className="font-serif text-xl font-bold text-[#2A0800]">
            Cannot open manuscript
          </h1>
          <p className="text-sm text-[#775144]">{message}</p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void mutate()}
              className="rounded-md bg-[#775144] px-4 py-2 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35]"
            >
              Retry
            </button>
            <Link
              href="/studio"
              className="rounded-md bg-[#2A0800]/8 px-4 py-2 text-xs font-semibold text-[#775144] transition hover:bg-[#2A0800]/14 hover:text-[#2A0800]"
            >
              Return to Studio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3 border-b border-[#2A0800]/12 pb-6">
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#2A0800]/10 px-3.5 py-1.5 font-sans text-sm font-medium text-[#2A0800] transition-colors hover:bg-[#2A0800]/18"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Quay lại Author Studio</span>
        </Link>
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#2A0800]">
            {novel.title}
          </h1>
          <p className="mt-1 font-sans text-sm font-medium text-[#2A0800]/75">
            Chăm chút bìa truyện, sắp xếp kệ sách từng tập và mở trang viết cho các chương.
          </p>
        </div>
      </div>

      <NovelMetadataPanel novel={novel} />

      <div className="space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-bold tracking-tight text-[#2A0800]">
            Kệ sách Tập &amp; Mục lục
          </h2>
          <p className="mt-1 text-sm font-medium text-[#2A0800]/75">
            Chọn một tập trên kệ để xem mục lục bên dưới, hoặc thêm chương mới trực tiếp
            trên trang giấy.
          </p>
        </div>

        <VolumesChaptersOrganizer novelId={novelId} novelTitle={novel.title} />
      </div>
    </div>
  );
}
