export function databaseOptions(connectionString) {
  const url = new URL(connectionString);
  const host = url.searchParams.get("host") || url.hostname;
  const local = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host) || host.startsWith("/");
  const ssl = process.env.DATABASE_SSL === "true" ||
    (process.env.DATABASE_SSL !== "false" && url.searchParams.get("sslmode") !== "disable" && !local);
  // pg parses sslmode after pool options. Keep certificate verification enabled for TLS.
  if (ssl && url.searchParams.has("sslmode")) url.searchParams.set("sslmode", "verify-full");
  if (!ssl) url.searchParams.set("sslmode", "disable");
  return {
    connectionString: url.toString(),
    connectionTimeoutMillis: 5000,
    statement_timeout: 15000,
    ssl: ssl ? { rejectUnauthorized: true } : false,
  };
}
