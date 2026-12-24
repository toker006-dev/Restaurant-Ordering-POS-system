import { migrateDatabase } from "../../src/db/migrate";
import { loadEnvFile, testDatabaseUrl } from "../../src/db/settings";

export default async function setup() {
  loadEnvFile();
  await migrateDatabase(testDatabaseUrl());
}
