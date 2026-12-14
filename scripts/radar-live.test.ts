import { expect, it, vi } from 'vitest';
import postgres from 'postgres';
import { decryptSecret } from '../src/lib/crypto';
import { runRadarTeam } from '../src/radar/team';
import { inspectRadarPortfolio } from '../src/radar/quality';

vi.mock('server-only', () => ({}));
vi.mock('ai',async importOriginal=>{
  const original=await importOriginal<typeof import('ai')>();
  return {...original,generateText:async (options:Parameters<typeof original.generateText>[0])=>{
    const result=await original.generateText(options);
    if(process.env.RADAR_DEBUG_COPY==='1')console.log('CREATIVE RESPONSE',result.text);
    return result;
  }};
});

// Opt-in, read-only integration check using the creator's latest verified run.
it.skipIf(process.env.RUN_LIVE_RADAR_CHECK !== '1')('checks the live Taste & Dare creative draft', async () => {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, connect_timeout: 10 });
  try {
    const [channel] = await sql`select id, user_id, dna from channels where lower(name)='taste & dare' limit 1`;
    const [brain] = await sql`select provider, model, encrypted_key from ai_connections where user_id=${channel.user_id} and "primary"=true and status='connected' limit 1`;
    const [run] = await sql`select payload from radar_runs where channel_id=${channel.id} order by created_at desc limit 1`;
    const ids: string[] = run.payload.research.evidenceIds;
    const rows = await sql`select payload from evidence where channel_id=${channel.id} and id in ${sql(ids)}`;
    console.log('INPUT', JSON.stringify({ model: brain.model, sources: rows.length, format: channel.dna.contentFormat, episodeFlow:channel.dna.episodeFlow, nonNegotiables:channel.dna.nonNegotiables, promise:channel.dna.promise, pillars:channel.dna.pillars }));
    const result = await runRadarTeam({ provider: brain.provider, apiKey: decryptSecret(brain.encrypted_key), selectedModel: process.env.RADAR_TEST_MODEL??brain.model, dna: channel.dna, evidence: rows.map(row => row.payload),onDraft:(cards,issues)=>console.log('DRAFT',JSON.stringify({cards:cards.map(card=>({idea:card.idea,game:card.game,stake:card.stake,location:card.location})),issues},null,2)) });
    expect(result.candidates.length).toBeGreaterThanOrEqual(3);
    expect(inspectRadarPortfolio(result.candidates,channel.dna,rows.map(row=>row.payload))).toEqual([]);
    console.log('OUTPUT', JSON.stringify(result.candidates.map(card => ({idea:card.idea, location:card.location, game:card.game, stake:card.stake, hook:card.hook, sourceIds:card.sourceIds})), null, 2));
  } finally {
    await sql.end();
  }
}, 60000);
