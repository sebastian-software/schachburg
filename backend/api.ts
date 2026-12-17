import { createServer } from "node:http";
import { Readable } from "node:stream";
import { handler, type Settings } from "./handler.ts";

export function api(settings: Settings) {
  const handle = handler(settings);
  return createServer(
    { requestTimeout: 10000, headersTimeout: 8000 },
    async (req, res) => {
      try {
        const headers = new Headers();
        // Forwarded client addresses count only behind a local reverse proxy.
        const peer = req.socket.remoteAddress ?? "";
        const proxied = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(peer);
        for (const name of [
          "origin",
          "authorization",
          "content-type",
          ...(proxied ? ["x-real-ip", "x-forwarded-for"] : []),
        ]) {
          const value = req.headers[name];
          if (typeof value === "string") headers.set(name, value);
        }
        const init: RequestInit & { duplex: "half" } = {
          method: req.method,
          headers,
          duplex: "half",
        };
        if (req.method === "POST")
          init.body = Readable.toWeb(req) as ReadableStream<Uint8Array>;
        const result = await handle(
          new Request("http://localhost" + (req.url || "/"), init),
          peer,
        );
        res
          .writeHead(result.status, Object.fromEntries(result.headers))
          .end(await result.text());
      } catch {
        res.writeHead(400).end();
      }
    },
  );
}
