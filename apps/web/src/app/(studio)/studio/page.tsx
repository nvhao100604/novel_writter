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
      <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        Restoring session from HttpOnly cookie...
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        Redirecting to login...
      </div>
    );
  }

  const activeUser = profile ?? user;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Author Studio</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Protected workspace connected to <code className="font-mono">{getApiBaseUrl()}</code>.
          </p>
        </div>
        <Link
          href="/studio/novels/new"
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          + Create Novel
        </Link>
      </div>

      <section className="rounded-xl border border-neutral-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Authenticated Session</h2>
            <p className="text-xs text-neutral-500">
              In-memory access token: {hasAccessToken() ? "present" : "missing"} · Refresh token:
              HttpOnly cookie
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleFetchMe}
              disabled={busyAction !== null}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
            >
              {busyAction === "me" ? "Loading /me..." : "Test GET /me"}
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={busyAction !== null}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
            >
              {busyAction === "refresh" ? "Refreshing..." : "Refresh Token"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={busyAction !== null}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {busyAction === "logout" ? "Signing out..." : "Logout"}
            </button>
          </div>
        </div>

        {actionMessage ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {actionMessage}
          </div>
        ) : null}

        {actionError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            {actionError}
          </div>
        ) : null}

        {activeUser ? (
          <dl className="grid gap-3 border-t border-neutral-100 pt-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-neutral-500">User ID</dt>
              <dd className="mt-0.5 font-mono text-xs text-neutral-800">{activeUser.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-neutral-500">Username</dt>
              <dd className="mt-0.5 text-neutral-900">@{activeUser.username}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-neutral-500">Email</dt>
              <dd className="mt-0.5 text-neutral-900">{activeUser.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-neutral-500">Display Name</dt>
              <dd className="mt-0.5 text-neutral-900">{activeUser.displayName ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-neutral-500">Created At</dt>
              <dd className="mt-0.5 text-xs text-neutral-700">
                {new Date(activeUser.createdAt).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-neutral-500">Updated At</dt>
              <dd className="mt-0.5 text-xs text-neutral-700">
                {new Date(activeUser.updatedAt).toLocaleString()}
              </dd>
            </div>
          </dl>
        ) : null}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="font-semibold">My Novels</h2>
          <p className="mt-1 text-sm text-neutral-500">Placeholder list for author novels.</p>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="font-semibold">Recent Drafts</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Jump straight into the{" "}
            <Link href="/studio/editor" className="underline">
              chapter editor
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
