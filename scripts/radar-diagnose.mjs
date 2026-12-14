import postgres from 'postgres';
import { createDecipheriv } from 'node:crypto';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

// Read-only diagnostics. Credentials stay in memory and are never printed.
const sql = postgres(process.env.DATABASE_URL, { max: 1, connect_timeout: 10 });
try {
  const [row] = await sql`select a.provider, a.model, a.encrypted_key, c.dna from ai_connections a join channels c on c.user_id=a.user_id where lower(c.name)='taste & dare' and a.primary=true and a.status='connected' limit 1`;
  if (!row) throw new Error('Taste & Dare has no connected primary Brain');
  console.log(JSON.stringify({ provider: row.provider, selectedModel: row.model }));
  if (process.argv.includes('--dna-only')) {
    console.log(JSON.stringify(row.dna));
    await sql.end();
    process.exit(0);
  }
  if (row.provider !== 'google') throw new Error('This diagnostic currently checks the Google model discovery path only');
  const [iv, tag, body] = row.encrypted_key.split('.').map(value => Buffer.from(value, 'base64url'));
  const cipher = createDecipheriv('aes-256-gcm', Buffer.from(process.env.ENCRYPTION_KEY, 'base64'), iv);
  cipher.setAuthTag(tag);
  const apiKey = Buffer.concat([cipher.update(body), cipher.final()]).toString('utf8');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Model discovery status ${response.status}`);
  const payload = await response.json();
  const models = (payload.models ?? []).filter(model => model.supportedGenerationMethods?.includes('generateContent')).map(model => model.name.replace(/^models\//, '')).filter(name => /gemini-.*flash(?!.*(?:image|live|tts|transcribe))/i.test(name));
  const selectedAvailable = models.includes(row.model.replace(/^models\//, ''));
  console.log(JSON.stringify({ selectedAvailable, availableFlashModels: models }));
  const model = selectedAvailable ? row.model : models.find(name => !/preview|lite/.test(name)) ?? models[0];
  if (!model) throw new Error('No compatible model was returned');
  const started = Date.now();
  const providerOptions=process.argv.includes('--thinking')?{google:{thinkingConfig:/^gemini-3/.test(model)?{thinkingLevel:/lite/.test(model)?'minimal':'low'}:{thinkingBudget:512}}}:undefined;
  const result = await generateText({ model: createGoogleGenerativeAI({ apiKey })(model), providerOptions, prompt: 'Return only the JSON object {"ready":true}.', maxRetries: 0, maxOutputTokens: 80, abortSignal: AbortSignal.timeout(20000) });
  console.log(JSON.stringify({ testedModel: model, elapsedMs: Date.now() - started, response: result.text, finishReason: result.finishReason }));
} catch (error) {
  console.error(JSON.stringify({ diagnosticError: error instanceof Error ? error.message.replace(/key=[^&\s]+/g, 'key=[redacted]') : 'Unknown error' }));
  process.exitCode = 1;
} finally {
  await sql.end();
}
