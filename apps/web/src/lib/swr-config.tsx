"use client";

import type { ReactNode } from "react";
import { SWRConfig } from "swr";
import { ApiClientError } from "./api-client";

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422]);

export function SwrProvider({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        dedupingInterval: 2000,
        errorRetryCount: 2,
        shouldRetryOnError(error: unknown) {
          if (error instanceof ApiClientError) {
            return !NON_RETRYABLE_STATUSES.has(error.status);
          }
          return true;
        },
      }}
    >
      {children}
    </SWRConfig>
  );
}
