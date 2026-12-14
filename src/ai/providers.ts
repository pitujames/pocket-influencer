export const AI_PROVIDERS = {
  google: { label: "Gemini", defaultModel: "gemini-3.8-flash", url: () => "https://generativelanguage.googleapis.com/v1beta/models", headers: (key: string) => ({ "x-goog-api-key": key }) },
  openai: { label: "OpenAI", defaultModel: "gpt-6.1-sol", url: () => "https://api.openai.com/v1/models", headers: (key: string) => ({ Authorization: `Bearer ${key}` }) },
  anthropic: { label: "Anthropic", defaultModel: "claude-3-5-sonnet-latest", url: () => "https://api.anthropic.com/v1/models", headers: (key: string) => ({ "x-api-key": key, "anthropic-version": "2023-06-01" }) },
  openrouter: { label: "OpenRouter", defaultModel: "openai/gpt-4o-mini", url: () => "https://openrouter.ai/api/v1/models", headers: (key: string) => ({ Authorization: `Bearer ${key}` }) },
  groq: { label: "Groq", defaultModel: "llama-3.3-70b-versatile", url: () => "https://api.groq.com/openai/v1/models", headers: (key: string) => ({ Authorization: `Bearer ${key}` }) },
  mistral: { label: "Mistral", defaultModel: "mistral-small-latest", url: () => "https://api.mistral.ai/v1/models", headers: (key: string) => ({ Authorization: `Bearer ${key}` }) },
  deepseek: { label: "DeepSeek", defaultModel: "deepseek-chat", url: () => "https://api.deepseek.com/models", headers: (key: string) => ({ Authorization: `Bearer ${key}` }) },
  xai: { label: "xAI", defaultModel: "grok-2-latest", url: () => "https://api.x.ai/v1/models", headers: (key: string) => ({ Authorization: `Bearer ${key}` }) },
} as const;

export type AIProviderId = keyof typeof AI_PROVIDERS;
export function isAIProvider(value: string): value is AIProviderId { return Object.hasOwn(AI_PROVIDERS, value); }

const retiredGeminiModels = new Set(["gemini-2.0-flash", "models/gemini-2.0-flash"]);
export function resolveProviderModel(provider: AIProviderId, model: string) {
  return provider === "google" && retiredGeminiModels.has(model.trim()) ? AI_PROVIDERS.google.defaultModel : model.trim();
}

export async function verifyProviderKey(provider: AIProviderId, apiKey: string, requestedModel = AI_PROVIDERS[provider].defaultModel as string) {
  const config = AI_PROVIDERS[provider];
  const model = requestedModel.trim().replace(/^models\//, "");
  if (!model) return { ok: false as const, error: "Choose a model before saving." };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    // Fetch the exact Google model: listing only page one falsely rejects models
    // on subsequent pages. Keep credentials in headers, never in request URLs.
    const url = provider === "google" ? `${config.url()}/${encodeURIComponent(model)}` : config.url();
    const response = await fetch(url, { headers: config.headers(apiKey), signal: controller.signal, cache: "no-store" });
    if (!response.ok) return { ok: false as const, error: response.status === 401 || response.status === 403 ? "Provider rejected this API key" : `Provider check failed (${response.status})` };
    const body = await response.json() as { data?: Array<{id?: string}>; name?: string; supportedGenerationMethods?: string[] };
    const available = provider === "google"
      ? (body.supportedGenerationMethods?.includes("generateContent") ? [body.name?.replace(/^models\//, "")] : [])
      : (body.data ?? []).map(item => item.id);
    // A catalog check establishes key/model visibility, not inference quota or quality.
    if (!model || !available.includes(model)) return { ok: false as const, error: "This model is not listed for this key. Enter an available model ID from your provider console." };
    return { ok: true as const, model };
  } catch {
    return { ok: false as const, error: "Provider could not be reached. Try again." };
  } finally { clearTimeout(timer); }
}
