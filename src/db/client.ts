import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
export const databaseConfigured = Boolean(url);
const client = postgres(url ?? "postgres://unconfigured:unconfigured@127.0.0.1:5432/unconfigured", { max: 3, idle_timeout: 20, connect_timeout: 10 });
export const db = drizzle(client, { schema });
