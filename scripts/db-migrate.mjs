import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import pg from "pg";

const { Client } = pg;
const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("ตั้งค่า DATABASE_URL หรือ DIRECT_URL ก่อนรัน npm run db:migrate");
}

function shouldUseSsl(url) {
  if (process.env.DATABASE_SSL === "false") {
    return false;
  }

  if (process.env.DATABASE_SSL === "true") {
    return true;
  }

  if (/sslmode=(disable|allow)/i.test(url)) {
    return false;
  }

  return !/(localhost|127\.0\.0\.1)/i.test(url);
}

// รันทุกไฟล์ .sql ในโฟลเดอร์ migrations เรียงตามชื่อ พร้อมเก็บประวัติใน schema_migrations
// และครอบแต่ละไฟล์ด้วย transaction เพื่อไม่ให้ตารางค้างอยู่ในสถานะครึ่งๆ กลางๆ เมื่อเกิด error
const migrationsDir = resolve(process.cwd(), "db/migrations");
const migrationFiles = (await readdir(migrationsDir))
  .filter((file) => file.endsWith(".sql"))
  .sort();

if (migrationFiles.length === 0) {
  throw new Error(`ไม่พบไฟล์ migration ใน ${migrationsDir}`);
}

const migrations = await Promise.all(
  migrationFiles.map(async (file) => ({
    file,
    statements: (await readFile(join(migrationsDir, file), "utf8"))
      .split(/;\s*(?:\n|$)/)
      .map((statement) =>
        statement
          .split("\n")
          .filter((line) => !line.trim().startsWith("--"))
          .join("\n")
          .trim(),
      )
      .filter(Boolean),
  })),
);

const client = new Client({
  connectionString,
  ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : undefined,
});

try {
  await client.connect();
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const appliedResult = await client.query("SELECT filename FROM schema_migrations");
  const appliedFiles = new Set(appliedResult.rows.map((row) => row.filename));

  let appliedCount = 0;
  let skippedCount = 0;

  for (const { file, statements } of migrations) {
    if (appliedFiles.has(file)) {
      skippedCount += 1;
      console.log(`  ${file}: already applied (skipped)`);
      continue;
    }

    await client.query("BEGIN");
    try {
      for (const statement of statements) {
        await client.query(statement);
      }

      await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }

    appliedCount += statements.length;
    console.log(`  ${file}: ${statements.length} statements applied`);
  }

  console.log(
    `PostgreSQL migration complete: ${appliedCount} statements applied, ${skippedCount} files skipped (${migrations.length} total).`,
  );
} finally {
  await client.end();
}
