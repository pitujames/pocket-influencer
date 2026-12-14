export function googleLoginConfigured(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()
    && env.GOOGLE_CLIENT_ID !== "not-configured" && env.GOOGLE_CLIENT_SECRET !== "not-configured");
}
