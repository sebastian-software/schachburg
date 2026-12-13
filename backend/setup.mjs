// Run locally. Never include the schema role in the deployed API environment.
import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import pg from "pg";
import { pathToFileURL } from "node:url";

async function connect(value, work) {
  const url = new URL(value);
  if (!["postgresql:", "postgres:"].includes(url.protocol)) throw Error();
  url.search = "";
  const client = new pg.Client({
    connectionString: url.href,
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 10000,
    query_timeout: 10000,
  });
  try {
    await client.connect();
    await work(client);
  } finally {
    await client.end();
  }
}

export async function setup(config, init, run = connect) {
  if (!config.DATABASE_URL) throw Error("Missing DATABASE_URL");
  const app = new URL(config.DATABASE_URL);
  const schema = new URL(config.SCHEMA_DATABASE_URL || config.DATABASE_URL);
  if (app.hostname !== schema.hostname || app.pathname !== schema.pathname) {
    throw Error("Database targets differ");
  }
  const isolated = config.DATABASE_SCHEMA === "schachburg";
  const table = isolated
    ? "schachburg.schachburg_families"
    : "schachburg_families";
  if (init) {
    const sql = await readFile(new URL("schema.sql", import.meta.url), "utf8");
    await run(schema.href, async (client) => {
      if (isolated)
        await client.query("CREATE SCHEMA IF NOT EXISTS schachburg");
      await client.query(sql.replace("schachburg_families", table));
    });
  }
  await run(app.href, async (client) => {
    await client.query(
      `SELECT family_id, revision, state FROM ${table} LIMIT 0`,
    );
    const { rows } = await client.query(`
      SELECT has_table_privilege('${table}','INSERT')
         AND has_table_privilege('${table}','UPDATE') AS writable`);
    if (!rows[0].writable) throw Error("Missing INSERT or UPDATE privileges");
  });
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const config = parseEnv(await readFile(process.argv[2], "utf8"));
    await setup(config, process.argv.includes("--init"));
    console.log("Family schema and application privileges OK");
  } catch (error) {
    // Avoid printing credentials, connection strings or server error details.
    console.error(
      "Check the configuration file, database targets and role privileges.",
      /^[A-Z0-9_]+$/.test(error.code ?? "") ? error.code : "",
    );
    process.exitCode = 1;
  }
}
