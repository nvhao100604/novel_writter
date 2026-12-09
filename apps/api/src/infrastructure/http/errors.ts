import type { ContentfulStatusCode } from "hono/utils/http-status";

export class AppError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;
  readonly details?: unknown;

  constructor(
    status: ContentfulStatusCode,
    code: string,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function badRequestError(message: string, details?: unknown): AppError {
  return new AppError(400, "VALIDATION_ERROR", message, details);
}

export function unauthorizedError(message = "Authentication required"): AppError {
  return new AppError(401, "UNAUTHORIZED", message);
}

export function forbiddenError(message = "Forbidden"): AppError {
  return new AppError(403, "FORBIDDEN", message);
}

export function notFoundError(message = "Resource not found"): AppError {
  return new AppError(404, "NOT_FOUND", message);
}

export function conflictError(code: string, message: string): AppError {
  return new AppError(409, code, message);
}
