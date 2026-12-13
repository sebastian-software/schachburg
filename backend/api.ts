import { createServer, type IncomingMessage } from "node:http";
import { createHash, createHmac } from "node:crypto";
import { change, validId } from "./model.js";

type Query = (sql: string, args: unknown[]) => Promise<{ rows: any[] }>;
type Settings = {
  origins: string[];
  families: Record<string, string>;
  query: Query;
  limit?: number;
  isolated?: boolean;
};
const hash = (code: string) => createHash("sha256").update(code).digest("hex");
class Failure extends Error {
  constructor(status: number) {
    super(String(status));
  }
}
async function read(req: IncomingMessage) {
  let text = "";
  req.setEncoding("utf8");
  for await (const part of req) {
    text += part;
    if (Buffer.byteLength(text) > 8192) throw new Failure(413);
  }
  try {
    return JSON.parse(text);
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
export function api({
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
      codes.has(hash(code))
    )
      throw Error("Invalid family configuration");
    codes.set(hash(code), family);
  }
  if (
    !codes.size ||
    !origins.length ||
    origins.some((x) => new URL(x).origin !== x)
  )
    throw Error("Missing family or origin");
  for (const family of Object.keys(families)) {
    const token = createHmac("sha256", families[family])
      .update("schachburg-v1/" + family)
      .digest("base64url");
    tokens.set(hash(token), family);
  }
  let minute = 0,
    total = 0;
  const counts = new Map<string, number>();
  return createServer(
    { requestTimeout: 10000, headersTimeout: 8000 },
    async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Vary", "Origin");
      try {
        const origin = req.headers.origin;
        if (!origin || !origins.includes(origin)) throw new Failure(403);
        res.setHeader("Access-Control-Allow-Origin", origin);
        if (!["/v1/connect", "/v1/sync"].includes(req.url ?? ""))
          throw new Failure(404);
        if (req.method === "OPTIONS") {
          res.setHeader(
            "Access-Control-Allow-Headers",
            "Authorization, Content-Type",
          );
          res.setHeader("Access-Control-Allow-Methods", "POST");
          res.setHeader("Access-Control-Max-Age", "3600");
          res.writeHead(204).end();
          return;
        }
        if (
          req.method !== "POST" ||
          req.headers["content-type"] !== "application/json"
        )
          throw new Failure(400);
        const now = Math.floor(Date.now() / 60000);
        if (now !== minute) {
          minute = now;
          total = 0;
          counts.clear();
        }
        if (++total > limit) throw new Failure(429);
        const connecting = req.url === "/v1/connect";
        const bearer = req.headers.authorization?.match(
          /^Bearer ([-_A-Za-z0-9]{22,128})$/,
        )?.[1];
        const family =
          bearer && (connecting ? codes : tokens).get(hash(bearer));
        if (!family) throw new Failure(401);
        const n = (counts.get(family) ?? 0) + 1;
        if (n > 30) throw new Failure(429);
        counts.set(family, n);
        const body = await read(req);
        if (connecting && body?.events?.length !== 0) throw new Failure(400);
        const result = await update(query, family, body, isolated);
        const token = connecting
          ? createHmac("sha256", families[family])
              .update("schachburg-v1/" + family)
              .digest("base64url")
          : undefined;
        res.end(JSON.stringify({ ...result, token, family }));
      } catch (e) {
        const status = e instanceof Failure ? Number(e.message) : 503;
        res.writeHead(status).end(JSON.stringify({ status }));
      }
    },
  );
}
