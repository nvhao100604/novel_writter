import {
  apiErrorResponseSchema,
  authResponseSchema,
  loginInputSchema,
  logoutResponseSchema,
  meResponseSchema,
  refreshResponseSchema,
  registerInputSchema,
  type AuthResponse,
  type LoginInput,
  type LogoutResponse,
  type MeResponse,
  type RefreshResponse,
  type RegisterInput,
  type UserProfile,
} from "@repo/contracts";

const DEFAULT_API_BASE_URL = "http://localhost:4000";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_API_BASE_URL;
  return base.replace(/\/+$/, "");
}

export function buildQueryString(
  params?: Record<string, string | number | boolean | null | undefined>,
): string {
  if (!params) return "";
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const str = String(value).trim();
    if (str.length === 0) continue;
    searchParams.set(key, str);
  }
  const serialized = searchParams.toString();
  return serialized.length > 0 ? `?${serialized}` : "";
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface ZodParser<T> {
  parse(data: unknown): T;
}

type AuthSyncListener = (user: UserProfile | null) => void;

// Access token is kept strictly in memory (never in localStorage or sessionStorage).
let inMemoryAccessToken: string | null = null;
let inFlightRefresh: Promise<RefreshResponse | null> | null = null;
const authSyncListeners = new Set<AuthSyncListener>();

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function hasAccessToken(): boolean {
  return inMemoryAccessToken !== null;
}

export function subscribeAuthSync(listener: AuthSyncListener): () => void {
  authSyncListeners.add(listener);
  return () => {
    authSyncListeners.delete(listener);
  };
}

function notifyAuthSync(user: UserProfile | null): void {
  for (const listener of authSyncListeners) {
    listener(user);
  }
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const raw: unknown = await response.json();
    const parsed = apiErrorResponseSchema.safeParse(raw);
    if (parsed.success) {
      return new ApiClientError(
        response.status,
        parsed.data.error.code,
        parsed.data.error.message,
        parsed.data.error.details,
      );
    }
  } catch {
    // Response was not JSON; fall back to status text.
  }

  return new ApiClientError(
    response.status,
    "HTTP_ERROR",
    response.statusText || `Request failed with status ${response.status}`,
  );
}

/**
 * Single-flight refresh helper: concurrent callers share one POST /api/auth/refresh
 * request so the HttpOnly refresh cookie is not raced across parallel 401 retries.
 */
export async function refreshSessionSingleFlight(): Promise<RefreshResponse | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        setAccessToken(null);
        notifyAuthSync(null);
        return null;
      }

      const raw: unknown = await response.json();
      const parsed = refreshResponseSchema.parse(raw);
      setAccessToken(parsed.accessToken);
      notifyAuthSync(parsed.user);
      console.info("[auth] Session refreshed successfully", {
        userId: parsed.user.id,
      });
      return parsed;
    } catch (error) {
      console.warn("[auth] Session refresh request failed", {
        reason: error instanceof Error ? error.message : "Network error",
      });
      setAccessToken(null);
      notifyAuthSync(null);
      return null;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

export interface ApiRequestOptions<T> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  responseSchema?: ZodParser<T>;
  retryOnUnauthorized?: boolean;
  signal?: AbortSignal;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions<T> = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    headers = {},
    responseSchema,
    retryOnUnauthorized = true,
    signal,
  } = options;

  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const execute = async (): Promise<Response> => {
    const requestHeaders = new Headers(headers);
    if (body !== undefined && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }

    const token = getAccessToken();
    if (token && !requestHeaders.has("Authorization")) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }

    return fetch(url, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "include",
      signal,
    });
  };

  let response = await execute();

  if (response.status === 401 && retryOnUnauthorized) {
    console.info("[auth] Protected request returned 401; attempting single-flight refresh", {
      path,
    });
    const refreshed = await refreshSessionSingleFlight();
    if (refreshed) {
      response = await execute();
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const raw: unknown = await response.json();
  return responseSchema ? responseSchema.parse(raw) : (raw as T);
}

export const authApi = {
  async register(input: RegisterInput): Promise<AuthResponse> {
    const validated = registerInputSchema.parse(input);
    const result = await apiRequest("/api/auth/register", {
      method: "POST",
      body: validated,
      responseSchema: authResponseSchema,
      retryOnUnauthorized: false,
    });
    setAccessToken(result.accessToken);
    notifyAuthSync(result.user);
    return result;
  },

  async login(input: LoginInput): Promise<AuthResponse> {
    const validated = loginInputSchema.parse(input);
    const result = await apiRequest("/api/auth/login", {
      method: "POST",
      body: validated,
      responseSchema: authResponseSchema,
      retryOnUnauthorized: false,
    });
    setAccessToken(result.accessToken);
    notifyAuthSync(result.user);
    return result;
  },

  async refresh(): Promise<RefreshResponse | null> {
    return refreshSessionSingleFlight();
  },

  async logout(): Promise<LogoutResponse> {
    try {
      return await apiRequest("/api/auth/logout", {
        method: "POST",
        responseSchema: logoutResponseSchema,
        retryOnUnauthorized: false,
      });
    } finally {
      setAccessToken(null);
      notifyAuthSync(null);
    }
  },

  async me(): Promise<MeResponse> {
    return apiRequest("/api/auth/me", {
      method: "GET",
      responseSchema: meResponseSchema,
      retryOnUnauthorized: true,
    });
  },
};
