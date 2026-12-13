"use client";

import { Feather, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/auth/auth-provider";

export function StudioGuard({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="space-y-6">
        <div className="aged-paper-card rounded-xl p-6">
          <div className="h-5 w-40 rounded bg-[#2A0800]/10" />
          <div className="mt-3 h-4 w-72 rounded bg-[#2A0800]/8" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="aged-paper-card rounded-xl p-6 space-y-4">
              <div className="h-5 w-3/4 rounded bg-[#2A0800]/10" />
              <div className="h-4 w-1/2 rounded bg-[#2A0800]/8" />
              <div className="h-14 w-full rounded bg-[#2A0800]/6" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const isDashboard = pathname === "/studio";
  const isNewNovel = pathname === "/studio/novels/new";
  const isEditor = pathname === "/studio/editor";

  if (isEditor) {
    return <section>{children}</section>;
  }

  return (
    <section className="space-y-7">
      <div className="aged-paper-card flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-3">
        <div className="inline-flex items-center gap-2 font-serif text-sm font-bold text-[#2A0800]">
          <Feather aria-hidden="true" className="h-4 w-4 text-[#775144]" strokeWidth={1.85} />
          <span>Author Studio</span>
        </div>
        <div className="flex items-center gap-2 font-sans text-xs font-semibold">
          <Link
            href="/studio"
            className={`rounded-md px-3 py-1.5 transition ${
              isDashboard
                ? "bg-[#775144] text-[#F2E8D2]"
                : "text-[#775144] hover:bg-[#2A0800]/8 hover:text-[#2A0800]"
            }`}
          >
            Dashboard
          </Link>
          <Link
            href="/studio/novels/new"
            className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 transition ${
              isNewNovel
                ? "bg-[#775144] text-[#F2E8D2]"
                : "text-[#775144] hover:bg-[#2A0800]/8 hover:text-[#2A0800]"
            }`}
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            <span>New Novel</span>
          </Link>
        </div>
      </div>
      {children}
    </section>
  );
}
