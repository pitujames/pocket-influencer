import {it,expect,vi} from "vitest";
import {testDNA,testIdea,testPlan} from "./fixtures/crew-plan";
vi.mock("server-only",()=>({}));
it.skipIf(process.env.CREW_SYNTHETIC_LIVE!=="1")("checks specialist output using exclusively fictional content",async()=>{
  process.loadEnvFile(".env.local");
  const {db}=await import("@/db/client");const {channels,aiConnections}=await import("@/db/schema");const {eq,and,ilike}=await import("drizzle-orm");
  const {buildCrewPlan}=await import("@/crew/team");const {inspectCrew}=await import("@/domain/crew");const {decryptSecret}=await import("@/lib/crypto");const {isAIProvider}=await import("@/ai/providers");
  // Read only the selected connection credentials; never load saved DNA or plans.
  const [brain]=await db.select({provider:aiConnections.provider,model:aiConnections.model,encryptedKey:aiConnections.encryptedKey}).from(aiConnections).innerJoin(channels,eq(channels.userId,aiConnections.userId)).where(and(ilike(channels.name,"%TASTE%DARE%"),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))throw Error("No connected AI Brain");
  const crew=await buildCrewPlan({provider:brain.provider,key:decryptSecret(brain.encryptedKey),model:brain.model,dna:testDNA,idea:testIdea,plan:testPlan,memory:[]});
  expect(inspectCrew(crew,testPlan)).toEqual([]);
  const {writeFile}=await import("node:fs/promises");
  await writeFile("C:/Users/GHOST/Documents/Codex/2026-09-13/files-pasted-by-the-user-you/creator-team-example.json",JSON.stringify({fictional:true,plan:testPlan,crew},null,2));
},150_000);
