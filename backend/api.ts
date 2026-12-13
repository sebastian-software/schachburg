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
        for (const name of ["origin", "authorization", "content-type"]) {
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
