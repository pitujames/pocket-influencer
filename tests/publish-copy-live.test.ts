import {it,expect,vi} from "vitest";
import {writeFile,mkdir} from "node:fs/promises";
vi.mock("server-only",()=>({}));

it.skipIf(process.env.PUBLISH_COPY_LIVE!=="1")("generates unedited factual creator copy from saved BYOK",async()=>{
 process.loadEnvFile(".env.local");
 const {db}=await import("@/db/client");const {channels,aiConnections}=await import("@/db/schema");
 const {and,eq,ilike}=await import("drizzle-orm");const {decryptSecret}=await import("@/lib/crypto");
 const {isAIProvider}=await import("@/ai/providers");const {generateFinishedVideoCopy}=await import("@/ai/publish-copy");
 const [channel]=await db.select().from(channels).where(ilike(channels.name,"%TASTE%DARE%")).limit(1);
 if(!channel)throw new Error("Channel unavailable");
 const [brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,channel.userId),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
 if(!brain||!isAIProvider(brain.provider))throw new Error("Connected primary BYOK unavailable");
 const cases=[
  {name:"grey-hunt",facts:"Jambli Naka, Thane ke Devi mele mein grey food dhoondhne ki race. Internet aur roads par grey khana nahi mila. Jo pehle grey food dhoondhega woh winner, loser bill bharega. Kya mila aur kaun jeeta abhi nahi bataya.",required:/grey/i},
  {name:"day4-wrong-answers",facts:"Day4 BLUE colour series. ₹200 ka Japanese blue fried rice with soup. Rapid fire questions: wrong answers only, sirf galat jawab. Winner eats, loser pays. Winner ya total bill nahi bataya.",required:/galat|wrong/i},
  {name:"day2-inverted-deal",facts:"Day2 WHITE colour series. Fish pan-fried noodles aur fried ice cream. Deal: jisko fried ice cream zyada pasand aayi, noodles ka bill woh bharega. Yeh loser-pays game nahi. Naam, winner aur price nahi diya.",required:/pasand/i},
 ];
 const results:unknown[]=[];
 for(const entry of cases.filter(entry=>!process.env.PUBLISH_COPY_CASE||entry.name===process.env.PUBLISH_COPY_CASE)){
  const start=Date.now();
  const result=await generateFinishedVideoCopy({provider:brain.provider,key:decryptSecret(brain.encryptedKey),model:brain.model,dna:channel.dna,description:entry.facts,sourceId:"11111111-1111-4111-8111-111111111111",onReview:async review=>{await mkdir("docs/qa",{recursive:true});await writeFile(`docs/qa/publish-copy-review-${entry.name}.json`,JSON.stringify(review,null,2));}});
  results.push({name:entry.name,facts:entry.facts,elapsedMs:Date.now()-start,...result});
  await mkdir("docs/qa",{recursive:true});await writeFile("docs/qa/unedited-publish-copy-2026-10-21.json",JSON.stringify(results,null,2));
  await writeFile(`docs/qa/unedited-copy-${entry.name}.json`,JSON.stringify({facts:entry.facts,...result},null,2));
  expect(result.packages).toHaveLength(6);expect(result.packages[0].caption).toMatch(entry.required);
  expect(Math.min(...Object.values(result.review.scores))).toBeGreaterThanOrEqual(4);
  if(entry.name==="day2-inverted-deal")expect(result.packages.some(p=>/loser.{0,12}(?:pay|bill)|haar(?:ne|a).{0,15}bill/i.test(p.caption))).toBe(false);
  console.log(JSON.stringify({case:entry.name,model:brain.model,attempts:result.review.attempts,scores:result.review.scores,title:result.packages.find(p=>p.platform==="youtube")?.title,elapsedMs:Date.now()-start}));
 }
},450_000);
