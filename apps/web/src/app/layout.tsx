import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteHeader } from "@/components/layout/site-header";
import { SwrProvider } from "@/lib/swr-config";
import "./globals.css";

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-lora",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Novel Platform",
  description: "Blog-style novel writing and reading platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${lora.variable} ${plusJakartaSans.variable}`}>
      <body className="min-h-screen bg-[#B6E0B6] font-sans text-[#2A0800] antialiased selection:bg-[#775144]/20 selection:text-[#2A0800]">
        <SwrProvider>
          <AuthProvider>
            <SiteHeader />
            <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
          </AuthProvider>
        </SwrProvider>
      </body>
    </html>
  );
}
