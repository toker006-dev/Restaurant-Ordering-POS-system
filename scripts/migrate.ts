import { migrateDatabase } from "../src/db/migrate";
import { loadEnvFile, requireSetting } from "../src/db/settings";

loadEnvFile();
await migrateDatabase(requireSetting("DATABASE_URL"));
console.log("Database is up to date");
