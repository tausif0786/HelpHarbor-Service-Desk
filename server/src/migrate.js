import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "./db.js";
const dir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../migrations",
);
const c = await pool.getConnection();
try {
  await c.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (id VARCHAR(190) PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
  );
  for (const file of fs
    .readdirSync(dir)
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    const [rows] = await c.query(
      "SELECT id FROM schema_migrations WHERE id=?",
      [file],
    );
    if (rows.length) continue;
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    for (const statement of sql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.trim())
      .filter(Boolean))
      await c.query(statement);
    await c.query("INSERT INTO schema_migrations(id) VALUES(?)", [file]);
    console.log("Applied", file);
  }
} finally {
  c.release();
  await pool.end();
}
