import {it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));

it.skipIf(process.env.BRAIN_LIVE!=="1")("checks saved primary inference without changing connections",async()=>{
  process.loadEnvFile(".env.local");
  const {db}=await import("@/db/client");
  const {channels,aiConnections}=await import("@/db/schema");
  const {and,eq,ilike}=await import("drizzle-orm");
  const {decryptSecret}=await import("@/lib/crypto");
  const {isAIProvider,verifyProviderKey}=await import("@/ai/providers");
  const {createUserModel}=await import("@/ai/model");
  const {generateText}=await import("ai");
  const {classifyAIFailure}=await import("@/ai/failures");
  const [channel]=await db.select().from(channels).where(ilike(channels.name,"%TASTE%DARE%")).limit(1);
  if(!channel)throw new Error("Creator channel not found");
  const [brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,channel.userId),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))throw new Error("No connected primary AI");
  if(process.env.BRAIN_CATALOG_ONLY==="1"){
    const checked=await verifyProviderKey(brain.provider,decryptSecret(brain.encryptedKey),brain.model);
    console.log(JSON.stringify({provider:brain.provider,model:brain.model,catalog:checked}));
    expect(checked.ok).toBe(true);return;
  }
  const started=Date.now();
  let response="";
  try{
    const result=await generateText({model:createUserModel(brain.provider,decryptSecret(brain.encryptedKey),brain.model),prompt:"Reply with the single word READY. This is a connection test.",maxOutputTokens:512,maxRetries:0,abortSignal:AbortSignal.timeout(25000)});
    response=result.text.trim();
    console.log(JSON.stringify({provider:brain.provider,model:brain.model,generated:Boolean(response),elapsedMs:Date.now()-started}));
  }catch(error){
    const status=typeof error==="object"&&error!==null&&"statusCode" in error?Number(error.statusCode):0;
    console.log(JSON.stringify({provider:brain.provider,model:brain.model,generated:false,status,reason:classifyAIFailure(error),elapsedMs:Date.now()-started}));
    throw new Error(`Saved AI generation unavailable (status ${status||"timeout/connection"}); no connection was changed`);
  }
  expect(response.length).toBeGreaterThan(0);
},45000);
