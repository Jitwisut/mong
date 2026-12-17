import "server-only";

import { Pool } from "pg";
import { databaseOptions } from "./database-options.mjs";

type GlobalWithPostgresPool = typeof globalThis & {
  __kornCoinsPostgresPool?: Pool;
};

const globalForPostgres = globalThis as GlobalWithPostgresPool;

function readPoolMax() {
  const parsed = Number.parseInt(process.env.DATABASE_POOL_MAX ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5;
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    return null;
  }

  const pool = new Pool({ ...databaseOptions(connectionString), max: readPoolMax() });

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
