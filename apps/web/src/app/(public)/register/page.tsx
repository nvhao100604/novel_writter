"use client";

import { registerInputSchema } from "@repo/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiClientError } from "@/lib/api-client";

interface FieldErrors {
  email?: string;
  username?: string;
  displayName?: string;
  password?: string;
}

export default function RegisterPage() {
  const { register, status } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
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

    const parsed = registerInputSchema.safeParse({
      email,
      username,
      password,
      displayName: displayName.trim().length > 0 ? displayName : undefined,
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        email: flattened.email?.[0],
        username: flattened.username?.[0],
        displayName: flattened.displayName?.[0],
        password: flattened.password?.[0],
      });
      return;
    }

    setSubmitting(true);
    try {
      await register(parsed.data);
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
          Create an account
        </h1>
        <p className="mt-1 text-sm text-[#775144]">
          Sign up to start writing and managing your novels.
        </p>

        {apiError ? (
          <div
            role="alert"
            className="mt-4 rounded-lg border-0 bg-[#9E2A2B]/10 px-3.5 py-2.5 text-sm font-medium text-[#9E2A2B]"
          >
            {apiError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-[#2A0800]"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="author@example.com"
              className="mt-1 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
            />
            {fieldErrors.email ? (
              <p className="mt-1 text-xs text-red-800">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="username"
              className="block text-sm font-medium text-[#2A0800]"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="pen_name"
              className="mt-1 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
            />
            {fieldErrors.username ? (
              <p className="mt-1 text-xs text-red-800">{fieldErrors.username}</p>
            ) : (
              <p className="mt-1 text-xs text-[#775144]">
                3–64 characters: letters, numbers, underscores, or hyphens.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="displayName"
              className="block text-sm font-medium text-[#2A0800]"
            >
              Display Name <span className="text-[#775144]">(optional)</span>
            </label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your pen name"
              className="mt-1 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
            />
            {fieldErrors.displayName ? (
              <p className="mt-1 text-xs text-red-800">{fieldErrors.displayName}</p>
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
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1 block w-full rounded-lg border-0 bg-[#FBF8F1] px-3.5 py-2.5 text-sm text-[#2A0800] placeholder:text-[#775144]/65 focus:outline-none focus:ring-2 focus:ring-[#2D5A3D]/25"
            />
            {fieldErrors.password ? (
              <p className="mt-1 text-xs text-red-800">{fieldErrors.password}</p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-lg border-0 bg-[#2D5A3D] px-4 py-2.5 text-sm font-semibold text-[#F2E8D2] shadow-[0_2px_8px_rgba(45,90,61,0.25)] transition hover:bg-[#22452E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A3D] disabled:opacity-50"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#775144]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#775144] underline decoration-[#775144]/40 underline-offset-4 hover:decoration-[#775144]"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
