import fs from "node:fs";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import { rootDir } from "./paths";

const DEFAULT_DATABASE_URL =
  "postgresql://postgres:postgres@localhost:5432/vnua_cinema";

let pool: Pool | null = null;
let ready: Promise<void> | null = null;

export interface DatabaseInfo {
  driver: "postgresql";
  url: string;
  connected: boolean;
}

function maskDatabaseUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.password) parsed.password = "****";
    return parsed.toString();
  } catch {
    return "postgresql://****";
  }
}

export function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL || DEFAULT_DATABASE_URL;
  if (url.startsWith("file:")) {
    throw new Error(
      "DATABASE_URL đang trỏ SQLite. Đặt postgresql://user:password@localhost:5432/vnua_cinema",
    );
  }
  return url;
}

export function getDatabaseInfo(): DatabaseInfo {
  return {
    driver: "postgresql",
    url: maskDatabaseUrl(getDatabaseUrl()),
    connected: Boolean(pool),
  };
}

function loadSchemaSql(): string {
  return fs.readFileSync(path.join(rootDir, "server/db/schema.sql"), "utf8");
}

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: getDatabaseUrl(),
    });
  }
  return pool;
}

export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function schemaStatements(): string[] {
  return loadSchemaSql()
    .split(/;\s*\n/)
    .map((statement) => statement.replace(/--[^\n]*/g, "").trim())
    .filter(Boolean);
}

export async function initDatabase(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const client = await getPool().connect();
      try {
        for (const statement of schemaStatements()) {
          await client.query(statement);
        }
      } finally {
        client.release();
      }
    })();
  }
  await ready;
}

export async function closeDb(): Promise<void> {
  await pool?.end();
  pool = null;
  ready = null;
}
