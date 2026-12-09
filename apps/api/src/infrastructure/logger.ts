type LogLevel = "info" | "warn" | "error";

export interface LogContext {
  module: string;
  action: string;
  userId?: string | null;
  [key: string]: unknown;
}

const SENSITIVE_KEY_PATTERN =
  /password|passwd|secret|token|cookie|authorization|hash/i;

function sanitizeContext(context: LogContext): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(context)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      continue;
    }
    if (value !== undefined) {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

function emit(level: LogLevel, message: string, context: LogContext): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...sanitizeContext(context),
  };

  const serialized = JSON.stringify(entry);

  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

export const appLogger = {
  info(message: string, context: LogContext): void {
    emit("info", message, context);
  },
  warn(message: string, context: LogContext): void {
    emit("warn", message, context);
  },
  error(message: string, context: LogContext): void {
    emit("error", message, context);
  },
};
