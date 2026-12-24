import { existsSync } from "node:fs";

/** For scripts and tests. Next.js reads .env by itself. */
export function loadEnvFile() {
  if (existsSync(".env")) process.loadEnvFile(".env");
}

export function requireSetting(name: "DATABASE_URL" | "TEST_DATABASE_URL") {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export function testDatabaseUrl() {
  const url = requireSetting("TEST_DATABASE_URL");
  if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL must name a database ending in _test.");
  }
  return url;
}
