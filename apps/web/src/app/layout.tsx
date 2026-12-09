import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Novel Platform",
  description: "Blog-style novel writing and reading platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
        <header className="border-b border-neutral-200 bg-white">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="text-lg font-semibold tracking-tight">
              Novel Platform
            </Link>
            <div className="flex items-center gap-6 text-sm font-medium text-neutral-600">
              <Link href="/" className="hover:text-neutral-900">
                Discover
              </Link>
              <Link href="/library" className="hover:text-neutral-900">
                Library
              </Link>
              <Link href="/studio" className="hover:text-neutral-900">
                Studio
              </Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
