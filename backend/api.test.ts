import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { api } from "./api.ts";
import {
  fresh,
  rating,
  validProfile,
  change,
  normalize,
  maxProfiles,
} from "./model.js";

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
    limit: 24,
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
    partial = true,
  ) => {
    const r = await fetch("http://127.0.0.1:" + address.port + "/v1/" + path, {
      method: "POST",
      headers: {
        Origin: site,
        Authorization: "Bearer " + secret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ events, device, partial }),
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
  // Older clients only read status codes and keep their queue on 422.
  assert.equal(
    (
      await call(
        token,
        [{ seq: 3, kind: "edit", id, key: "elo", value: 4000 }],
        a,
        "sync",
        origin,
        false,
      )
    ).status,
    422,
  );
  // A rejected event is consumed and reported. Later events still apply.
  const refused = await call(token, [
    { seq: 3, kind: "edit", id, key: "elo", value: 4000 },
    { seq: 4, kind: "star", id, lesson: 4 },
  ]);
  assert.equal(refused.status, 200);
  assert.equal(refused.ack, 4);
  assert.deepEqual(refused.rejected, [{ seq: 3, reason: "invalid" }]);
  assert.equal(refused.profiles[0].elo, 1016);
  assert.deepEqual(refused.profiles[0].stars, [4]);
  // A gap, e.g. after restoring a backup, does not block the device.
  const gap = await call(token, [{ seq: 9, kind: "star", id, lesson: 2 }]);
  assert.equal(gap.ack, 9);
  assert.deepEqual(gap.profiles[0].stars, [4, 2]);
  // Two devices fill the family offline. The second add is rejected alone.
  const ids = Array.from({ length: maxProfiles }, (_, i) =>
    (i + 10).toString(16).padStart(32, "0"),
  );
  for (let i = 0; i < 10; i += 5)
    await call(
      token,
      ids.slice(i, i + 5).map((x, j) => ({
        kind: "add",
        id: x,
        profile: fresh(x, "Kind " + (i + j), 0),
        seq: 10 + i + j,
      })),
    );
  const late = ids.at(-1) as string;
  assert.equal(
    (
      await call(token, [
        { kind: "add", id: ids[10], profile: fresh(ids[10], "Mia", 2), seq: 1 },
      ], "e".repeat(32))
    ).profiles.length,
    maxProfiles,
  );
  const full = await call(
    token,
    [
      { kind: "add", id: late, profile: fresh(late, "Ben", 3), seq: 3 },
      { kind: "result", id: late, opponent: 1000, score: 1, seq: 4 },
      { kind: "star", id, lesson: 1, seq: 5 },
    ],
    b,
  );
  assert.equal(full.status, 200);
  assert.equal(full.ack, 5);
  assert.deepEqual(full.rejected, [
    { seq: 3, reason: "full" },
    { seq: 4, reason: "missing" },
  ]);
  assert.deepEqual(full.profiles[0].stars, [4, 2, 1]);
  // Deleting frees a place. Deleting twice is harmless.
  const removed = await call(
    token,
    [
      { kind: "remove", id: ids[0], seq: 6 },
      { kind: "remove", id: ids[0], seq: 7 },
      { kind: "add", id: late, profile: fresh(late, "Ben", 3), seq: 8 },
    ],
    b,
  );
  assert.deepEqual(removed.rejected, []);
  assert.ok(!removed.profiles.some((p: any) => p.id === ids[0]));
  assert.ok(removed.profiles.some((p: any) => p.id === late));
  // Older clients send no partial flag. A change for a deleted profile must not
  // block their queue, while the following result still counts once.
  const old = await call(
    token,
    [
      { kind: "edit", id: ids[0], key: "theme", value: "lake", seq: 9 },
      { kind: "result", id: late, opponent: 1000, score: 1, seq: 10 },
    ],
    b,
    "sync",
    origin,
    false,
  );
  assert.equal(old.status, 200);
  assert.equal(old.ack, 10);
  assert.equal(old.profiles.find((p: any) => p.id === late).wins, 1);
  // A malformed change keeps its 422, even for a missing profile.
  for (const event of [
    { kind: "result", seq: 11 },
    { kind: "result", id: ids[0], seq: 11 },
  ])
    assert.equal(
      (await call(token, [event], b, "sync", origin, false)).status,
      422,
    );
  // Adding to a full family still answers 422 for them.
  assert.equal(
    (
      await call(
        token,
        [{ kind: "add", id: ids[0], profile: fresh(ids[0], "Ida", 4), seq: 11 }],
        b,
        "sync",
        origin,
        false,
      )
    ).status,
    422,
  );
  // A full device table forgets the least active device instead of refusing new ones.
  const seen = Object.fromEntries(
    Array.from({ length: 128 }, (_, i) => [
      i.toString(16).padStart(32, "0"),
      i + 1,
    ]),
  );
  const today = Math.floor(Date.now() / 86400000);
  const used = Object.fromEntries(
    Object.keys(seen).map((d, i) => [d, i ? today : today - 31]),
  );
  const devices = (recent: object) =>
    db.query(
      "UPDATE schachburg.schachburg_families SET state=state||$1::jsonb WHERE family_id='a'",
      [JSON.stringify({ seen, used: recent })],
    );
  const newcomer = "f".repeat(32);
  // Devices that wrote within the last month keep their counter.
  for (const recent of [{ ...used, ["0".repeat(32)]: today }]) {
    await devices(recent);
    assert.equal(
      (await call(token, [{ kind: "star", id, lesson: 3, seq: 1 }], newcomer))
        .status,
      409,
    );
  }
  await devices(used);
  assert.equal(
    (await call(token, [{ kind: "star", id, lesson: 3, seq: 1 }], newcomer))
      .ack,
    1,
  );
  const {
    rows: [{ state }],
  } = await db.query<{ state: any }>(
    "SELECT state FROM schachburg.schachburg_families WHERE family_id='a'",
  );
  assert.equal(Object.keys(state.seen).length, 128);
  assert.equal(state.seen[newcomer], 1);
  assert.equal(state.seen["0".repeat(32)], undefined);
  let limited = 0;
  while ((await call(token)).status !== 429) limited++;
  assert.ok(limited > 0 && limited < 15);
});

test("Profiles written by a newer app version stay readable", () => {
  const id = "d".repeat(32);
  const future = {
    ...fresh(id, "Luna", 30),
    theme: "galaxy",
    pieces: "robots",
    music: true,
    stars: [0, 7],
  };
  assert.ok(validProfile(future));
  const known = normalize(future);
  assert.equal(known.theme, "wood");
  assert.equal(known.pieces, "ink");
  assert.equal(known.avatar, 0);
  assert.ok(!("music" in known));
  assert.deepEqual(known.stars, [0]);
  assert.deepEqual(normalize({ ...future, stars: Array(32).fill(1) }).stars, [1]);
  assert.ok(!validProfile({ ...future, name: "<b>" }));
  assert.ok(!validProfile({ ...future, elo: 5000 }));
  assert.ok(!validProfile({ ...future, theme: 5 }));
  const players: any[] = [];
  change(players, { kind: "add", id, profile: future });
  assert.deepEqual(players[0], known);
  // Unknown settings are ignored, wrong types and rating fields are not.
  change(players, { kind: "edit", id, key: "theme", value: "galaxy" });
  change(players, { kind: "edit", id, key: "music", value: true });
  assert.deepEqual(players[0], known);
  change(players, { kind: "edit", id, key: "theme", value: "lake" });
  assert.equal(players[0].theme, "lake");
  for (const [key, value] of [
    ["theme", 3],
    ["elo", 4000],
    ["stars", []],
    ["avatar", -1],
  ])
    assert.throws(() => change(players, { kind: "edit", id, key, value }));
  change(players, { kind: "remove", id });
  assert.equal(players.length, 0);
  assert.throws(
    () => change(players, { kind: "star", id, lesson: 1 }),
    /Profil fehlt/,
  );
});

test("Failed logins cannot exhaust the budget of authenticated families", async () => {
  const { handler } = await import("./handler.ts");
  const { createHmac } = await import("node:crypto");
  const secret = randomBytes(24).toString("base64url");
  const token = createHmac("sha256", secret)
    .update("schachburg-v1/test")
    .digest("base64url");
  const origin = "https://sebastian-software.github.io";
  let calls = 0;
  const handle = handler({
    families: { test: secret },
    origins: [origin],
    limit: 20,
    query: async () => {
      calls++;
      return { rows: [] };
    },
  });
  const send = (key: string, ip: string) =>
    handle(
      new Request("https://example.org/v1/sync", {
        method: "POST",
        headers: {
          origin,
          authorization: "Bearer " + key,
          "content-type": "application/json",
          "x-real-ip": ip,
        },
        body: JSON.stringify({ device: "b".repeat(32), events: [] }),
      }),
    );
  const wrong = randomBytes(24).toString("base64url");
  const statuses = [];
  for (let i = 0; i < 12; i++) statuses.push((await send(wrong, "1.1.1.1")).status);
  assert.deepEqual(statuses.slice(9), [401, 429, 429]);
  assert.equal((await send(wrong, "2.2.2.2")).status, 401);
  for (let i = 0; i < 40; i++) await send(wrong, "3.3.3." + (i % 20));
  assert.equal((await send(wrong, "4.4.4.4")).status, 429);
  assert.equal(calls, 0);
  assert.equal((await send(token, "1.1.1.1")).status, 200);
  assert.equal(calls, 1);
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
