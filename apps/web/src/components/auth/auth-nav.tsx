"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./auth-provider";

export function AuthNav() {
  const { user, status, logout } = useAuth();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await logout();
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  if (status === "loading") {
    return <span className="text-xs text-[#F2E8D2]/65">Checking session...</span>;
  }

  if (user) {
    const initial = (user.displayName?.trim() || user.username).charAt(0).toUpperCase();

    return (
      <div className="flex items-center gap-3">
        <Link
          href="/studio"
          className="group inline-flex items-center gap-2 rounded-md py-0.5 pr-1.5 text-sm font-medium text-[#F2E8D2]/90 transition hover:text-[#F2E8D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B6E0B6]"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#775144] text-xs font-semibold text-[#F2E8D2] transition group-hover:bg-[#5e3f35]"
          >
            {initial}
          </span>
          <span>@{user.username}</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="cursor-pointer rounded-md border-0 bg-[#F2E8D2]/12 px-3.5 py-1.5 text-xs font-medium text-[#F2E8D2] transition hover:bg-[#775144] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B6E0B6] disabled:opacity-50"
        >
          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <Link
        href="/login"
        className="rounded-md px-3 py-1.5 text-sm font-medium text-[#F2E8D2]/75 transition hover:bg-[#F2E8D2]/10 hover:text-[#F2E8D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B6E0B6]"
      >
        Login
      </Link>
      <Link
        href="/register"
        className="rounded-md border-0 bg-[#775144] px-3.5 py-1.5 text-xs font-semibold text-[#F2E8D2] transition hover:bg-[#5e3f35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B6E0B6]"
      >
        Register
      </Link>
    </div>
  );
}
