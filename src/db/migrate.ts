import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

const MIGRATION_LOCK = 7_300_001;

/** Brings a database up to date. Safe to run from two processes at once. */
export async function migrateDatabase(connectionString: string) {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [MIGRATION_LOCK]);
    await migrate(drizzle({ client }), { migrationsFolder: "src/db/migrations" });
  } finally {
    await client.end();
  }
}
