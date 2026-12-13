import { change, validId } from "./model.js";

type Query = (sql: string, args: unknown[]) => Promise<{ rows: any[] }>;
export type Settings = {
  origins: string[];
  families: Record<string, string>;
  query: Query;
  limit?: number;
  isolated?: boolean;
};
const encoder = new TextEncoder();
const encode = (buffer: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const hash = async (value: string) =>
  encode(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
async function sign(code: string, family: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(code),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return encode(
    await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode("schachburg-v1/" + family),
    ),
  );
}
class Failure extends Error {
  constructor(status: number) {
    super(String(status));
  }
}
async function read(req: Request) {
  if (!req.body) throw new Failure(400);
  const reader = req.body.getReader();
  const bytes = new Uint8Array(8192);
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (length + value.length > bytes.length) {
      void reader.cancel().catch(() => {});
      throw new Failure(413);
    }
    bytes.set(value, length);
    length += value.length;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  } catch {
    throw new Failure(400);
  }
}
// All operations in a batch commit together. Revision checks guard parallel
// writers; the per-device counter makes an uncertain HTTP retry idempotent.
async function update(
  query: Query,
  family: string,
  body: any,
  isolated: boolean,
) {
  // Poolers may switch sessions. Never depend on a session-level search_path.
  const table = isolated
    ? "schachburg.schachburg_families"
    : "schachburg_families";
  if (
    !body ||
    !validId(body.device) ||
    !Array.isArray(body.events) ||
    body.events.length > 10
  )
    throw new Failure(400);
  const { device, events } = body;
  for (let retry = 0; retry < 5; retry++) {
    const {
      rows: [row],
    } = await query(`SELECT revision,state FROM ${table} WHERE family_id=$1`, [
      family,
    ]);
    const state = row?.state ?? { profiles: [], seen: {} };
    const old = state.seen[device] ?? 0;
    let ack = old;
    for (const event of events) {
      if (!event || !Number.isSafeInteger(event.seq) || event.seq < 1)
        throw new Failure(400);
      if (event.seq <= ack) continue;
      if (event.seq !== ack + 1) throw new Failure(409);
      try {
        change(state.profiles, event);
      } catch {
        throw new Failure(422);
      }
      ack = event.seq;
    }
    if (ack !== old) {
      if (!old && Object.keys(state.seen).length >= 128) throw new Failure(409);
      state.seen[device] = ack;
      const result = row
        ? await query(
            `UPDATE ${table} SET state=$2,revision=revision+1 WHERE family_id=$1 AND revision=$3 RETURNING revision`,
            [family, JSON.stringify(state), row.revision],
          )
        : await query(
            `INSERT INTO ${table} (family_id,state,revision) VALUES ($1,$2,1) ON CONFLICT DO NOTHING RETURNING revision`,
            [family, JSON.stringify(state)],
          );
      if (!result.rows.length) continue;
    }
    return { profiles: state.profiles, ack };
  }
  throw new Failure(409);
}
export function handler({
  origins,
  families,
  query,
  limit = 300,
  isolated = false,
}: Settings) {
  const codes = new Map<string, string>(),
    tokens = new Map<string, string>();
  for (const [family, code] of Object.entries(families)) {
    if (
      !/^[a-z0-9_-]{1,48}$/.test(family) ||
      typeof code !== "string" ||
      !/^[-_A-Za-z0-9]{22,128}$/.test(code) ||
      codes.has(code)
    )
      throw Error("Invalid family configuration");
    codes.set(code, family);
  }
  if (
    !codes.size ||
    !origins.length ||
    origins.some((x) => new URL(x).origin !== x)
  )
    throw Error("Missing family or origin");
  const ready = Promise.all(
    [...codes].map(async ([code, family]) => {
      tokens.set(await hash(await sign(code, family)), family);
      return [await hash(code), family] as const;
    }),
  ).then((entries) => new Map(entries));
  let minute = 0,
    total = 0;
  const counts = new Map<string, number>();
  return async (req: Request): Promise<Response> => {
    const headers = new Headers({
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
      Vary: "Origin",
    });
    try {
      const origin = req.headers.get("origin");
      if (!origin || !origins.includes(origin)) throw new Failure(403);
      headers.set("Access-Control-Allow-Origin", origin);
      const path = new URL(req.url).pathname;
      if (!["/v1/connect", "/v1/sync"].includes(path)) throw new Failure(404);
      if (req.method === "OPTIONS") {
        headers.set(
          "Access-Control-Allow-Headers",
          "Authorization, Content-Type",
        );
        headers.set("Access-Control-Allow-Methods", "POST");
        headers.set("Access-Control-Max-Age", "3600");
        return new Response(null, { status: 204, headers });
      }
      if (
        req.method !== "POST" ||
        req.headers.get("content-type") !== "application/json"
      )
        throw new Failure(400);
      const now = Math.floor(Date.now() / 60000);
      if (now !== minute) {
        minute = now;
        total = 0;
        counts.clear();
      }
      if (++total > limit) throw new Failure(429);
      const connecting = path === "/v1/connect";
      const bearer = req.headers
        .get("authorization")
        ?.match(/^Bearer ([-_A-Za-z0-9]{22,128})$/)?.[1];
      const hashes = await ready;
      const family =
        bearer && (connecting ? hashes : tokens).get(await hash(bearer));
      if (!family) throw new Failure(401);
      const n = (counts.get(family) ?? 0) + 1;
      if (n > 30) throw new Failure(429);
      counts.set(family, n);
      const body = await read(req);
      if (connecting && body?.events?.length !== 0) throw new Failure(400);
      const result = await update(query, family, body, isolated);
      const token = connecting
        ? await sign(families[family], family)
        : undefined;
      return Response.json({ ...result, token, family }, { headers });
    } catch (e) {
      const status = e instanceof Failure ? Number(e.message) : 503;
      return Response.json({ status }, { status, headers });
    }
  };
}
