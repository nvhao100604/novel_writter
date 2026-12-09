"use client";

import { loginInputSchema } from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiClientError } from "@/lib/api-client";

interface FieldErrors {
  identifier?: string;
  password?: string;
}

export default function LoginPage() {
  const { login, status } = useAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/studio");
    }
  }, [status, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setApiError(null);

    const parsed = loginInputSchema.safeParse({
      identifier,
      password,
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        identifier: flattened.identifier?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      router.push("/studio");
    } catch (error) {
      if (error instanceof ApiClientError) {
        setApiError(`${error.message} (${error.status})`);
      } else {
        setApiError("Unable to reach the authentication server. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="aged-paper-card mx-auto max-w-md rounded-xl p-7">
      <div
        aria-hidden="true"
        className="aged-paper-grain pointer-events-none absolute inset-0 opacity-[0.035]"
      />
      <div className="relative">
        <h1 className="font-serif text-2xl font-bold tracking-tight text-[#2A0800]">
          Sign in
        </h1>
        <p className="mt-1 text-sm text-[#775144]">
          Sign in with your email address or username.
        </p>

        {apiError ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-800/25 bg-red-900/8 px-3.5 py-2.5 text-sm text-red-900"
          >
            {apiError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="identifier"
              className="block text-sm font-medium text-[#2A0800]"
            >
              Email or Username
            </label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="author@example.com or pen_name"
              className="mt-1 block w-full rounded-lg border border-[#775144]/35 bg-[#F2E8D2]/50 px-3.5 py-2 text-sm text-[#2A0800] placeholder:text-[#775144]/70 focus:border-[#775144] focus:outline-none focus:ring-2 focus:ring-[#775144]/60"
            />
            {fieldErrors.identifier ? (
              <p className="mt-1 text-xs text-red-800">{fieldErrors.identifier}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-[#2A0800]"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              className="mt-1 block w-full rounded-lg border border-[#775144]/35 bg-[#F2E8D2]/50 px-3.5 py-2 text-sm text-[#2A0800] placeholder:text-[#775144]/70 focus:border-[#775144] focus:outline-none focus:ring-2 focus:ring-[#775144]/60"
            />
            {fieldErrors.password ? (
              <p className="mt-1 text-xs text-red-800">{fieldErrors.password}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#775144] px-4 py-2.5 text-sm font-semibold text-[#F2E8D2] transition hover:bg-[#775144]/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#775144] disabled:opacity-50"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#775144]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#775144] underline decoration-[#775144]/40 underline-offset-4 hover:decoration-[#775144]"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
