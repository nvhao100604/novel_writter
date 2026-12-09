import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Loads local env files (.env.local, .env) from the current package directory
 * and the monorepo root without overriding already-set environment variables.
 */
export function loadLocalEnv(): void {
  const candidates = [
    resolve(process.cwd(), ".env.local"),
    resolve(process.cwd(), ".env"),
    resolve(process.cwd(), "../../.env.local"),
    resolve(process.cwd(), "../../.env"),
  ];

  for (const filePath of candidates) {
    if (existsSync(filePath) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(filePath);
    }
  }
}
