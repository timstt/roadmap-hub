import { readdir, readFile } from "node:fs/promises";
import { pool } from "./pool.js";

const dir = new URL("../../db/migrations/", import.meta.url);

async function migrate() {
  const client = await pool.connect();

  try {
    // 1. Створити журнал, якщо його ще немає
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    // 2. Дізнатися, що вже виконано
    const result = await client.query<{ name: string }>(
      "SELECT name FROM schema_migrations"
    );
    const applied = result.rows.map((row) => row.name);

    // 3. Знайти SQL-файли й відсортувати за номером
    const files = (await readdir(dir))
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      if (applied.includes(file)) {
        console.log(`skip  ${file}`);
        continue;
      }

      const sql = await readFile(new URL(file, dir), "utf8");

      // 4. Виконати файл у транзакції
      try {
        await client.query("BEGIN");
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations (name) VALUES ($1)",
          [file]
        );
        await client.query("COMMIT");
        console.log(`done  ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error("Migration failed:", error);
  process.exitCode = 1;
});