import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { api } from "./api.ts";
import { fresh, rating, validProfile, change } from "./model.js";

test("Elo updates", () => {
  assert.equal(rating(1000, 1000, 1), 1016);
  assert.equal(rating(1000, 1000, 0), 984);
  assert.equal(rating(1000, 1000, 0.5), 1000);
  assert.ok(rating(1000, 1600, 1) > 1016);
});
test("Postgres family isolation, validation, replay, concurrent updates and limits", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec("CREATE SCHEMA schachburg; SET search_path TO schachburg");
  await db.exec(await readFile(new URL("schema.sql", import.meta.url), "utf8"));
  await db.exec("RESET search_path");
  const code = randomBytes(24).toString("hex"),
    other = randomBytes(24).toString("hex");
  const origin = "https://example.org";
  let queries = 0;
  const server = api({
    isolated: true,
    families: { a: code, b: other },
    origins: [origin],
    limit: 15,
    query: async (sql, args) => {
      queries++;
      return db.query(sql, args);
    },
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.close();
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error();
  const a = "a".repeat(32),
    b = "b".repeat(32),
    id = "c".repeat(32);
  const call = async (
    secret: string,
    events: unknown[] = [],
    device = a,
    path = "sync",
    site = origin,
  ) => {
    const r = await fetch("http://127.0.0.1:" + address.port + "/v1/" + path, {
      method: "POST",
      headers: {
        Origin: site,
        Authorization: "Bearer " + secret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ events, device }),
    });
    return { status: r.status, ...((await r.json()) as any) };
  };
  assert.equal((await call(other)).status, 401);
  assert.equal(
    (await call(code, [], a, "connect", "https://invalid.example")).status,
    403,
  );
  assert.equal(queries, 0);
  const { token } = await call(code, [], a, "connect");
  assert.ok(token && token !== code);
  const profile = fresh(id, "Karo", 1);
  assert.equal(
    (await call(token, [{ kind: "add", id, profile, seq: 1 }])).ack,
    1,
  );
  const win = [{ kind: "result", id, opponent: 1000, score: 1, seq: 2 }];
  await Promise.all([
    call(token, win),
    call(token, [{ kind: "edit", id, key: "theme", value: "lake", seq: 1 }], b),
  ]);
  const saved = await call(token, win);
  assert.equal(saved.profiles[0].theme, "lake");
  assert.equal(saved.profiles[0].elo, 1016);
  assert.equal(saved.profiles[0].wins, 1);
  assert.equal(saved.profiles[0].eloHistory.length, 1);
  assert.deepEqual(
    saved.profiles[0].eloHistory[0].slice(1),
    [1000, 1016, 1000, 1],
  );
  assert.equal((await call(other, [], a, "connect")).profiles.length, 0);
  assert.equal(
    (await call(token, [{ seq: 3, kind: "edit", id, key: "elo", value: 4000 }]))
      .status,
    422,
  );
  assert.equal(
    (await call(token, [{ seq: 4, kind: "star", id, lesson: 2 }])).status,
    409,
  );
  assert.equal(
    (await call(token, [{ seq: 3, kind: "star", id, lesson: 4 }])).ack,
    3,
  );
  for (let i = 0; i < 5; i++) await call(token);
  assert.equal((await call(token)).status, 429);
});

test("Elo history starts at the old rating, preserves offline dates and bounds imports", () => {
  const id = "b".repeat(32);
  const old = { ...fresh(id, "Tiger", 0), elo: 1250 } as Omit<
    ReturnType<typeof fresh>,
    "eloHistory"
  > & { eloHistory?: number[][] };
  delete old.eloHistory;
  assert.ok(validProfile(old));
  const players = [old];
  for (let i = 0; i < 55; i++) {
    change(players, {
      kind: "result",
      id,
      time: 1700000000 + i,
      opponent: 1250,
      score: [1, 0, 0.5][i % 3],
    });
    if (i === 0)
      assert.deepEqual(old.eloHistory?.[0], [1700000000, 1250, 1266, 1250, 1]);
  }
  const p = players[0];
  assert.ok(p.eloHistory);
  assert.equal(p.eloHistory.length, 50);
  assert.equal(p.eloHistory[0][0], 1700000005);
  assert.equal(p.eloHistory.at(-1)?.[2], p.elo);
  assert.ok(validProfile(p));
  assert.ok(
    !validProfile({ ...p, eloHistory: [...p.eloHistory, p.eloHistory[0]] }),
  );
  assert.ok(!validProfile({ ...p, eloHistory: [[0, 1000, 4000, 1000, 1]] }));
  assert.throws(() =>
    change(players, { kind: "result", id, time: -1, opponent: 1000, score: 1 }),
  );
});

test("Schema setup checks a separate runtime role without reading family data", async (t) => {
  const { setup } = await import("./setup.mjs");
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec("CREATE ROLE chess_app");
  const config = {
    DATABASE_URL: "postgres://chess_app@local:6432/chess",
    SCHEMA_DATABASE_URL: "postgres://admin@local/chess",
  };
  const run = async (
    target: string,
    work: (client: PGlite) => Promise<unknown>,
  ) => {
    await db.exec(
      new URL(target).username === "admin"
        ? "RESET ROLE"
        : "SET ROLE chess_app",
    );
    await work(db);
  };
  await assert.rejects(setup(config, true, run), /permission denied/);
  await db.exec("RESET ROLE; GRANT SELECT ON schachburg_families TO chess_app");
  await assert.rejects(setup(config, false, run), /Missing INSERT/);
  await db.exec(
    "RESET ROLE; GRANT INSERT, UPDATE ON schachburg_families TO chess_app",
  );
  await setup(config, true, run);
  await setup(config, false, run);
  const isolated = { ...config, DATABASE_SCHEMA: "schachburg" };
  await assert.rejects(setup(isolated, true, run), /permission denied/);
  await db.exec(
    "RESET ROLE; GRANT USAGE ON SCHEMA schachburg TO chess_app; GRANT SELECT, INSERT, UPDATE ON schachburg.schachburg_families TO chess_app",
  );
  await setup(isolated, false, run);
  await assert.rejects(
    setup(
      { ...config, DATABASE_URL: "postgres://chess_app@other/chess" },
      true,
      run,
    ),
    /targets differ/,
  );
});

test("Cold edge instances accept existing tokens and reject oversized requests before SQL", async () => {
  const { handler } = await import("./handler.ts");
  const { createHmac } = await import("node:crypto");
  const secret = randomBytes(24).toString("base64url");
  const token = createHmac("sha256", secret)
    .update("schachburg-v1/test")
    .digest("base64url");
  const origin = "https://sebastian-software.github.io";
  let calls = 0;
  const sync = (body: string) =>
    handler({
      families: { test: secret },
      origins: [origin],
      isolated: true,
      query: async (sql) => {
        assert.match(sql, /FROM schachburg\.schachburg_families/);
        calls++;
        return { rows: [] };
      },
    })(
      new Request("https://example.org/v1/sync", {
        method: "POST",
        headers: {
          origin,
          authorization: "Bearer " + token,
          "content-type": "application/json",
        },
        body,
      }),
    );
  assert.equal((await sync(" ".repeat(8193))).status, 413);
  assert.equal(calls, 0);
  assert.equal(
    (await sync(JSON.stringify({ device: "b".repeat(32), events: [] }))).status,
    200,
  );
  assert.equal(calls, 1);
});
