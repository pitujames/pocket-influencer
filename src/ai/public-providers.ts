import { AI_PROVIDERS, type AIProviderId } from "./providers";

// A small public catalogue; legacy saved connections keep working.
export const PUBLIC_AI_PROVIDERS = ["google", "openai"] as const satisfies readonly AIProviderId[];
export function initialBrainSelection(connections: Array<{provider:string;model:string;primary:boolean}>) {
  const saved = connections.find(item => item.primary && PUBLIC_AI_PROVIDERS.some(id => id === item.provider));
  const provider = (saved?.provider ?? "google") as typeof PUBLIC_AI_PROVIDERS[number];
  return { provider, model: saved?.model ?? AI_PROVIDERS[provider].defaultModel };
}
