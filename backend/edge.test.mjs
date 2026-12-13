import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";

test("Bundled Bunny script handles an authenticated round trip through the HTTP adapter", async (t) => {
  const bundle = await readFile(
    new URL("dist/schachburg.js", import.meta.url),
    "utf8",
  );
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec("CREATE SCHEMA schachburg; SET search_path TO schachburg");
  await db.exec(await readFile(new URL("schema.sql", import.meta.url), "utf8"));
  const secret = randomBytes(24).toString("base64url");
  const env = {
    DATABASE_URL: "postgres://app:example@unit.pg.psdb.cloud/postgres",
    FAMILY_CODES: JSON.stringify({ test: secret }),
  };
  let calls = 0;
  const fetch = async (url, init) => {
    assert.equal(url, "https://unit.pg.psdb.cloud/sql");
    assert.equal(init.redirect, "error");
    assert.equal(init.headers["Neon-Connection-String"], env.DATABASE_URL);
    const { query, params } = JSON.parse(init.body);
    calls++;
    const { rows } = await db.query(query, params);
    return Response.json({ rows });
  };
  let handle;
  const code = bundle.replace(
    'import * as BunnySDK from "@bunny.net/edgescript-sdk";',
    "",
  );
  new Function("BunnySDK", "Deno", "fetch", code)(
    {
      net: {
        http: {
          serve(fn) {
            handle = fn;
          },
        },
      },
    },
    { env: { get: (key) => env[key] } },
    fetch,
  );
  const device = "b".repeat(32),
    id = "c".repeat(32);
  const run = async (path, key, events = []) =>
    handle(
      new Request("https://example.org/v1/" + path, {
        method: "POST",
        headers: {
          origin: "https://sebastian-software.github.io",
          authorization: "Bearer " + key,
          "content-type": "application/json",
        },
        body: JSON.stringify({ device, events }),
      }),
    );
  assert.equal((await run("connect", "bad")).status, 401);
  assert.equal(calls, 0);
  const { token } = await (await run("connect", secret)).json();
  const { fresh } = await import("./model.js");
  await run("sync", token, [
    { kind: "add", profile: fresh(id, "Test", 2), id, seq: 1 },
  ]);
  await run("sync", token, [
    { kind: "result", id, opponent: 1000, score: 1, seq: 2 },
  ]);
  const result = await (await run("sync", token)).json();
  assert.equal(result.profiles[0].elo, 1016);
  assert.equal(result.ack, 2);
});
