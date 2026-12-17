// Runtime APIs that bunny.ts uses on Bunny Edge Scripting. The build keeps the
// SDK external because Bunny provides it, so only its used surface is typed.
declare const Deno: { env: { get(name: string): string | undefined } };
declare module "@bunny.net/edgescript-sdk" {
  export const net: {
    http: { serve(handler: (request: Request) => Promise<Response>): void };
  };
}
