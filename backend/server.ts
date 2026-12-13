import pg from "pg";
import { api } from "./api.ts";

const url = new URL(process.env.DATABASE_URL ?? "");
if (!["postgresql:", "postgres:"].includes(url.protocol))
  throw Error("PostgreSQL URL required");
// Ignore libpq SSL options in the dashboard URL. Always verify the certificate.
url.search = "";
const pool = new pg.Pool({
  connectionString: url.href,
  ssl: { rejectUnauthorized: true },
  max: 3,
  connectionTimeoutMillis: 5000,
  query_timeout: 5000,
});
pool.on("error", () => console.error("Database connection lost"));
const server = api({
  isolated: process.env.DATABASE_SCHEMA === "schachburg",
  families: JSON.parse(process.env.FAMILY_CODES ?? "{}"),
  origins: (process.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()),
  query: (sql, args) => pool.query(sql, args),
});
server.listen(
  Number(process.env.PORT ?? 8080),
  process.env.HOST ?? "127.0.0.1",
);
