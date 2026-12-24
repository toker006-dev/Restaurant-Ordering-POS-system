import { connect } from "../../src/db/client";
import { migrateDatabase } from "../../src/db/migrate";
import { testDatabaseUrl } from "../../src/db/settings";
import { loadSampleRestaurant } from "../../src/sample/load-sample-restaurant";

export default async function setup() {
  await migrateDatabase(testDatabaseUrl());
  const db = connect(testDatabaseUrl());
  await loadSampleRestaurant(db);
  await db.$client.end();
}
