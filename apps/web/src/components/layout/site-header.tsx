"use client";

import { BookMarked, BookOpen, Feather } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AuthNav } from "@/components/auth/auth-nav";

const NAV_LINKS = [
  {
    href: "/",
    label: "Discover",
    icon: null,
    match: (path: string) => path === "/" || path.startsWith("/novels"),
  },
  {
    href: "/library",
    label: "Library",
    icon: BookMarked,
    match: (path: string) => path.startsWith("/library"),
  },
  {
    href: "/studio",
    label: "Studio",
    icon: Feather,
    match: (path: string) => path.startsWith("/studio"),
  },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 bg-[#2A0800] text-[#F2E8D2] shadow-[0_4px_16px_rgba(42,8,0,0.22)]">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 font-serif text-lg font-bold tracking-tight text-[#F2E8D2] transition hover:text-[#F2E8D2]/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B6E0B6]"
        >
          <BookOpen
            aria-hidden="true"
            className="h-5 w-5 text-[#F2E8D2] transition-transform duration-200 group-hover:scale-105"
            strokeWidth={1.85}
          />
          <span>Novel Platform</span>
        </Link>

        <div className="flex items-center gap-5 font-sans text-sm font-medium">
          <div className="flex items-center gap-1.5">
            {NAV_LINKS.map((item) => {
              const isActive = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B6E0B6] ${
                    isActive
                      ? "bg-[#775144] text-[#F2E8D2]"
                      : "text-[#F2E8D2]/75 hover:bg-[#F2E8D2]/10 hover:text-[#F2E8D2]"
                  }`}
                >
                  {Icon ? (
                    <Icon aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  ) : null}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="h-4 w-px bg-[#F2E8D2]/15" aria-hidden="true" />
          <AuthNav />
        </div>
      </nav>
    </header>
  );
}
