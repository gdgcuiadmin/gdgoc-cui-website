// Neon's URLs say sslmode=require. pg already treats that as verify-full (check the certificate and host)
// but warns that a future version will weaken it, so ask for verify-full outright.
export function postgresUrl(url: string): string;
export function postgresUrl(url: string | undefined): string | undefined;
export function postgresUrl(url: string | undefined) {
  if (!url) return url;
  const parsed = new URL(url);
  const mode = parsed.searchParams.get("sslmode");
  if (mode === "prefer" || mode === "require" || mode === "verify-ca")
    parsed.searchParams.set("sslmode", "verify-full");
  return parsed.toString();
}
