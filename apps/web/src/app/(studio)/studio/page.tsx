"use client";

import type { UserProfile } from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiClientError, getApiBaseUrl, hasAccessToken } from "@/lib/api-client";

export default function StudioDashboardPage() {
  const { user, status, fetchMe, refreshSession, logout } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"me" | "refresh" | "logout" | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;

    let active = true;
    setBusyAction("me");
    setActionError(null);

    fetchMe()
      .then((me) => {
        if (!active) return;
        setProfile(me);
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiClientError && error.status === 401) {
          router.replace("/login");
          return;
        }
        setActionError(
          error instanceof ApiClientError
            ? `${error.message} (${error.status})`
            : "Failed to load current user profile.",
        );
      })
      .finally(() => {
        if (active) setBusyAction(null);
      });

    return () => {
      active = false;
    };
  }, [status, fetchMe, router]);

  async function handleFetchMe() {
    setBusyAction("me");
    setActionMessage(null);
    setActionError(null);
    try {
      const me = await fetchMe();
      setProfile(me);
      setActionMessage(`GET /api/auth/me succeeded at ${new Date().toLocaleTimeString()}.`);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 401) {
        router.replace("/login");
        return;
      }
      setActionError(
        error instanceof ApiClientError
          ? `${error.message} (${error.status})`
          : "Failed to call GET /api/auth/me.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRefresh() {
    setBusyAction("refresh");
    setActionMessage(null);
    setActionError(null);
    try {
      const refreshedUser = await refreshSession();
      if (!refreshedUser) {
        router.replace("/login");
        return;
      }
      setProfile(refreshedUser);
      setActionMessage(
        `POST /api/auth/refresh succeeded at ${new Date().toLocaleTimeString()}. Access token rotated in memory.`,
      );
    } catch (error) {
      setActionError(
        error instanceof ApiClientError
          ? `${error.message} (${error.status})`
          : "Failed to refresh session.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLogout() {
    setBusyAction("logout");
    setActionMessage(null);
    setActionError(null);
    try {
      await logout();
      router.push("/login");
    } catch (error) {
      setActionError(
        error instanceof ApiClientError
          ? `${error.message} (${error.status})`
          : "Failed to log out.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  if (status === "loading") {
    return (
      <div className="aged-paper-card rounded-xl p-6 text-sm text-[#775144]">
        Restoring session from HttpOnly cookie...
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="aged-paper-card rounded-xl p-6 text-sm text-[#775144]">
        Redirecting to login...
      </div>
    );
  }

  const activeUser = profile ?? user;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2A0800]/25 pb-5">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-[#2A0800]">
            Author Studio
          </h1>
          <p className="mt-1 text-sm text-[#775144]">
            Protected workspace connected to{" "}
            <code className="font-mono text-[#2A0800]">{getApiBaseUrl()}</code>.
          </p>
        </div>
        <Link
          href="/studio/novels/new"
          className="rounded-lg bg-[#775144] px-4 py-2 text-sm font-semibold text-[#F2E8D2] transition hover:bg-[#775144]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#775144]"
        >
          + Create Novel
        </Link>
      </div>

      <section className="aged-paper-card space-y-4 rounded-xl p-6">
        <div
          aria-hidden="true"
          className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.035]"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-base font-bold text-[#2A0800]">
              Authenticated Session
            </h2>
            <p className="text-xs text-[#775144]">
              In-memory access token: {hasAccessToken() ? "present" : "missing"} · Refresh token:
              HttpOnly cookie
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFetchMe}
              disabled={busyAction !== null}
              className="rounded-lg border border-[#775144]/35 bg-[#F2E8D2]/60 px-3 py-1.5 text-xs font-medium text-[#2A0800] transition hover:border-[#775144] hover:text-[#775144] disabled:opacity-50"
            >
              {busyAction === "me" ? "Loading /me..." : "Test GET /me"}
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={busyAction !== null}
              className="rounded-lg border border-[#775144]/35 bg-[#F2E8D2]/60 px-3 py-1.5 text-xs font-medium text-[#2A0800] transition hover:border-[#775144] hover:text-[#775144] disabled:opacity-50"
            >
              {busyAction === "refresh" ? "Refreshing..." : "Refresh Token"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={busyAction !== null}
              className="rounded-lg bg-[#2A0800] px-3 py-1.5 text-xs font-medium text-[#F2E8D2] transition hover:bg-[#2A0800]/85 disabled:opacity-50"
            >
              {busyAction === "logout" ? "Signing out..." : "Logout"}
            </button>
          </div>
        </div>

        {actionMessage ? (
          <div className="relative rounded-lg border border-[#775144]/25 bg-[#775144]/8 px-3.5 py-2 text-xs text-[#775144]">
            {actionMessage}
          </div>
        ) : null}

        {actionError ? (
          <div
            role="alert"
            className="relative rounded-lg border border-red-800/25 bg-red-900/8 px-3.5 py-2 text-xs text-red-900"
          >
            {actionError}
          </div>
        ) : null}

        {activeUser ? (
          <dl className="relative grid gap-3 border-t border-[#775144]/20 pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[#775144]">User ID</dt>
              <dd className="mt-0.5 font-mono text-xs text-[#2A0800]">{activeUser.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#775144]">Username</dt>
              <dd className="mt-0.5 text-[#2A0800]">@{activeUser.username}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#775144]">Email</dt>
              <dd className="mt-0.5 text-[#2A0800]">{activeUser.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#775144]">Display Name</dt>
              <dd className="mt-0.5 text-[#2A0800]">{activeUser.displayName ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#775144]">Created At</dt>
              <dd className="mt-0.5 text-xs text-[#2A0800]/85">
                {new Date(activeUser.createdAt).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#775144]">Updated At</dt>
              <dd className="mt-0.5 text-xs text-[#2A0800]/85">
                {new Date(activeUser.updatedAt).toLocaleString()}
              </dd>
            </div>
          </dl>
        ) : null}
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="aged-paper-card rounded-xl p-6">
          <h2 className="font-serif font-bold text-[#2A0800]">My Novels</h2>
          <p className="mt-1 text-sm text-[#775144]">
            Placeholder list for author novels.
          </p>
        </div>
        <div className="aged-paper-card rounded-xl p-6">
          <h2 className="font-serif font-bold text-[#2A0800]">Recent Drafts</h2>
          <p className="mt-1 text-sm text-[#775144]">
            Jump straight into the{" "}
            <Link
              href="/studio/editor"
              className="font-semibold text-[#775144] underline decoration-[#775144]/40 underline-offset-4 hover:decoration-[#775144]"
            >
              chapter editor
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
