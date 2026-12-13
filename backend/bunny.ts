import * as BunnySDK from "@bunny.net/edgescript-sdk";
import { handler } from "./handler.ts";
import { httpQuery } from "./planetscale.ts";
let serve: ReturnType<typeof handler>;
BunnySDK.net.http.serve(async (request: Request) => {
  try {
    serve ??= handler({
      origins: ["https://sebastian-software.github.io"],
      families: JSON.parse(Deno.env.get("FAMILY_CODES") || "{}"),
      isolated: true,
      query: httpQuery(Deno.env.get("DATABASE_URL") || ""),
    });
    return await serve(request);
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
});
