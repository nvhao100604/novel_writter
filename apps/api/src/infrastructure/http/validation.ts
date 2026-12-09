import { slugSchema, uuidSchema } from "@repo/contracts";
import type { Context } from "hono";
import { badRequestError } from "./errors.js";

export interface ZodSchemaLike<T> {
  safeParse(input: unknown):
    | { success: true; data: T }
    | {
        success: false;
        error: { flatten(): { fieldErrors: unknown; formErrors: unknown } };
      };
}

export async function parseJsonBody<T>(
  c: Context,
  schema: ZodSchemaLike<T>,
): Promise<T> {
  let rawBody: unknown;
  try {
    rawBody = await c.req.json();
  } catch {
    throw badRequestError("Invalid JSON request body");
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    throw badRequestError("Invalid request payload", parsed.error.flatten());
  }

  return parsed.data;
}

export function parseQuery<T>(c: Context, schema: ZodSchemaLike<T>): T {
  const rawQuery = c.req.query();
  const parsed = schema.safeParse(rawQuery);
  if (!parsed.success) {
    throw badRequestError("Invalid query parameters", parsed.error.flatten());
  }
  return parsed.data;
}

export function parseUuidParam(c: Context, paramName: string): string {
  const value = c.req.param(paramName);
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw badRequestError(`Invalid ${paramName} parameter`, {
      param: paramName,
    });
  }
  return parsed.data;
}

export function parseSlugParam(c: Context, paramName = "slug"): string {
  const value = c.req.param(paramName);
  const parsed = slugSchema.safeParse(value);
  if (!parsed.success) {
    throw badRequestError(`Invalid ${paramName} parameter`, {
      param: paramName,
    });
  }
  return parsed.data;
}
