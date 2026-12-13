export function httpQuery(uri: string) {
  const db = new URL(uri);
  if (
    !["postgres:", "postgresql:"].includes(db.protocol) ||
    !db.hostname.endsWith(".pg.psdb.cloud") ||
    !db.password
  )
    throw Error("PlanetScale Postgres URL required");
  const url = "https://" + db.hostname + "/sql";
  return async (query: string, params: unknown[]) => {
    const response = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(4500),
      headers: {
        "Neon-Connection-String": uri,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, params }),
    });
    if (!response.ok) throw Error("Database unavailable");
    const result = await response.json();
    if (!Array.isArray(result.rows)) throw Error("Invalid database response");
    return result;
  };
}
