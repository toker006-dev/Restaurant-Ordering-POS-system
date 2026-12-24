import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export function connect(connectionString: string) {
  const pool = new Pool({ connectionString });
  // Without a listener, losing an idle connection would stop the whole server.
  pool.on("error", (error) => console.error("Lost an idle database connection", error));
  return drizzle({ client: pool, schema });
}

export type Database = ReturnType<typeof connect>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
