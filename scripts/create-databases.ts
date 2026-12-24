import { Client, escapeIdentifier } from "pg";
import { loadEnvFile, requireSetting, testDatabaseUrl } from "../src/db/settings";

loadEnvFile();

for (const databaseUrl of [requireSetting("DATABASE_URL"), testDatabaseUrl()]) {
  const url = new URL(databaseUrl);
  const name = decodeURIComponent(url.pathname.slice(1));
  url.pathname = "/postgres";

  const client = new Client({ connectionString: url.toString() });
  await client.connect();
  try {
    const existing = await client.query("select 1 from pg_database where datname = $1", [name]);
    if (existing.rowCount) {
      console.log(`${name} already exists`);
    } else {
      await client.query(`create database ${escapeIdentifier(name)}`);
      console.log(`${name} created`);
    }
  } finally {
    await client.end();
  }
}
