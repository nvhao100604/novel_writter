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
    return <span className="text-xs text-neutral-400">Checking session...</span>;
  }

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <Link
          href="/studio"
          className="text-sm font-medium text-neutral-700 hover:text-neutral-950"
        >
          @{user.username}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
        >
          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/login"
        className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
      >
        Login
      </Link>
      <Link
        href="/register"
        className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-700"
      >
        Register
      </Link>
    </div>
  );
}
