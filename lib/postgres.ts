import "server-only";

import { Pool } from "pg";

type GlobalWithPostgresPool = typeof globalThis & {
  __kornCoinsPostgresPool?: Pool;
};

const globalForPostgres = globalThis as GlobalWithPostgresPool;

function shouldUseSsl(connectionString: string) {
  if (process.env.DATABASE_SSL === "false") {
    return false;
  }

  if (process.env.DATABASE_SSL === "true") {
    return true;
  }

  if (/sslmode=(disable|allow)/i.test(connectionString)) {
    return false;
  }

  return !/(localhost|127\.0\.0\.1)/i.test(connectionString);
}

function readPoolMax() {
  const parsed = Number.parseInt(process.env.DATABASE_POOL_MAX ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    return null;
  }

  const pool = new Pool({
    connectionString,
    max: readPoolMax(),
    ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : undefined,
  });

  // ป้องกัน Node process พังจาก unhandled 'error' event เมื่อ idle connection หลุดกลางคัน
  pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error.", error);
  });

  return pool;
}

export const postgresPool =
  globalForPostgres.__kornCoinsPostgresPool ?? createPool();

if (process.env.NODE_ENV !== "production" && postgresPool) {
  globalForPostgres.__kornCoinsPostgresPool = postgresPool;
}

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}
