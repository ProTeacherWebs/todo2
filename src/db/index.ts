import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as dotenv from "dotenv";
import * as schema from "./schema";

dotenv.config({ path: ".env.local" });

const url = process.env.TURSO_DATABASE_URL?.trim() || "file:local.db";
const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;

const globalForDb = globalThis as unknown as {
  libsqlClient?: Client;
};

export const client: Client =
  globalForDb.libsqlClient ??
  createClient({
    url,
    authToken,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.libsqlClient = client;
}

export const db = drizzle(client, { schema });

export function getDbMode(): "turso" | "local" {
  return url.startsWith("libsql:") ? "turso" : "local";
}
