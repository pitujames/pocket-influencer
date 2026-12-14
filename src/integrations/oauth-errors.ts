type ProviderPayload = Record<string, unknown>;

export function oauthSessionFailureMessage(value: unknown): string | undefined {
  if (typeof value !== "string" || !["state_mismatch", "state_invalid", "state_not_found", "connection-session"].includes(value)) return;
  return "Connection failed: this sign-in could not be verified. It may have expired or been opened in another browser. Start a fresh connection below and finish in this browser. No new connection was saved.";
}

function objectValue(value: unknown): ProviderPayload | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as ProviderPayload
    : undefined;
}

function firstText(...values: unknown[]) {
  return values.find((value): value is string => typeof value === "string" && value.trim().length > 0);
}

export function providerErrorMessage(payload: ProviderPayload, status: number) {
  const nested = objectValue(payload.error);
  const message = firstText(
    payload.error_description,
    payload.error_message,
    payload.message,
    nested?.error_user_msg,
    nested?.message,
    nested?.error_description,
  );
  const code = nested?.code ?? payload.code;
  const subcode = nested?.error_subcode ?? payload.error_subcode;
  const suffix = [
    typeof code === "string" || typeof code === "number" ? `code ${code}` : null,
    typeof subcode === "string" || typeof subcode === "number" ? `subcode ${subcode}` : null,
  ].filter(Boolean).join(", ");
  return message ? `${message}${suffix ? ` (${suffix})` : ""}` : `Provider returned ${status}`;
}

export function oauthFailureReason(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("api access blocked")) return "meta-account-blocked";
  if (message.includes("redirect") || message.includes("redirect_uri")) return "redirect-uri";
  if (message.includes("client secret") || message.includes("app secret") || message.includes("invalid client")) return "credentials";
  if (message.includes("authorization code") || message.includes("code has been used") || message.includes("expired")) return "authorization-code";
  if (message.includes("permission") || message.includes("scope")) return "permissions";
  if (message.includes("business") || message.includes("professional") || message.includes("account type")) return "account-eligibility";
  return "provider";
}
