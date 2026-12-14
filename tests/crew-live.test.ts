import {it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
it.skipIf(process.env.CREW_LIVE!=="1")("reviews real saved DNA with a saved plan or an illustrative unsaved episode",async()=>{
  process.loadEnvFile(".env.local");
  const {db}=await import("@/db/client");
  const {channels,aiConnections,artifacts,projects}=await import("@/db/schema");
  const {eq,and,desc,ilike}=await import("drizzle-orm");
  const {masterPlanSchema}=await import("@/domain/plan-schema");
  const {buildCrewPlan}=await import("@/crew/team");
  const {loadCrewMemory}=await import("@/crew/memory");
  const {inspectCrew,inspectCrewGrounding}=await import("@/domain/crew");
  const {inspectEpisodeReality}=await import("@/domain/episode-reality");
  const {inspectCreativeQuality}=await import("@/domain/plan-quality");
  const {decryptSecret}=await import("@/lib/crypto");
  const {isAIProvider}=await import("@/ai/providers");
  const [channel]=await db.select().from(channels).where(ilike(channels.name,"%TASTE%DARE%")).limit(1);
  expect(channel).toBeDefined();
  const [brain]=await db.select().from(aiConnections).where(and(eq(aiConnections.userId,channel.userId),eq(aiConnections.primary,true),eq(aiConnections.status,"connected"))).limit(1);
  if(!brain||!isAIProvider(brain.provider))throw Error("No connected AI Brain");
  const [saved]=await db.select({payload:artifacts.payload,idea:projects.originalIdea}).from(artifacts).innerJoin(projects,eq(projects.id,artifacts.projectId)).where(and(eq(projects.channelId,channel.id),eq(artifacts.kind,"master_plan"))).orderBy(desc(artifacts.createdAt)).limit(1);
  const key=decryptSecret(brain.encryptedKey);
  const fixedBrief=process.env.CREW_FIXED_BRIEF==="1"&&!saved;
  let idea=saved?.idea??"Illustrative test, not a confirmed booking: Thane mein consenting adult subscriber ki favourite food jagah par creator aur subscriber ka fresh, fair game. Loser sirf actual pre-agreed food order ka bill bharega; winner khayega. Venue, menu, price, winner and staff cooperation unverified. Design a concrete game with objective scoring, equal turns and tie-break. No RPS, generic menu-memory, compulsory example budgets, dangerous eating or fasting. No viral claims.";
  let plan;
  if(saved)plan=masterPlanSchema.parse(saved.payload);
  else if(fixedBrief){
    const fixture=await import("./fixtures/crew-plan");
    idea=fixture.testIdea;plan=structuredClone(fixture.testPlan);
  }else{
    const {generatePlanDraft}=await import("@/ai/plan-generation");
    const {createUserModel}=await import("@/ai/model");
    let issues:string[]=[];
    for(let attempt=0;attempt<3;attempt++){
      const result=await generatePlanDraft({model:createUserModel(brain.provider,key,brain.model),provider:brain.provider,includeGrowth:false,
        system:"You are an experienced creator, not a form filler. Every prose field must follow primary DNA language. Treat DNA budget/game examples as optional inspiration. Unknown prices and results stay unknown. Never replace exact rules with the words fair food game. First design the actual game before writing a script.",
        prompt:`CURRENT DATE:${new Date().toISOString()}\nBuild an illustrative shoot-ready plan, no crew yet. Give a game with a named concrete action: exactly what each person does, how many equal turns, objective scoring, tie-break, visible proof and agreed actual bill. Make first spoken beat equal selectedHook and selectedHook one of hookOptions. Outcomes conditional, never pre-write a tied score or winner. Restaurant permission happens before shooting, not a boring scripted scene. Specific venue/menu/price unverified; list pre-shoot checks, do not invent. Use available resources. Separate real game duration from edited running time. ALL prose natural Roman Hinglish, including shoot/edit and packages. Six distinct native packages, empty evidenceIds, sourceArtifactId test-only. Omit timing/seo/engagement for this focused unsaved shoot/handoff test; don't invent peak hours.\nDNA:${JSON.stringify(channel.dna)}\nIDEA:${idea}\nCORRECT ALL:${issues.join(" ")}`});
      plan=result.object;
      issues=[...inspectCreativeQuality(plan),...inspectEpisodeReality(plan,idea,channel.dna)];
      if(!issues.length)break;
    }
    if(issues.length)throw Error(`Live episode rejected: ${issues.join(" ")}`);
  }
  if(!plan)throw Error("No test plan");
  const {writeFile}=await import("node:fs/promises");
  await writeFile("C:/Users/GHOST/Documents/Codex/2026-09-13/files-pasted-by-the-user-you/creator-story-live-draft.json",JSON.stringify({status:"Draft under review, not approved",plan},null,2));
  const memory=await loadCrewMemory(channel.userId,channel.id);
  const crew=await buildCrewPlan({provider:brain.provider,key,model:brain.model,dna:channel.dna,idea,plan,memory});
  expect(inspectCrew(crew,plan)).toEqual([]);
  expect(inspectCrewGrounding(crew,{idea,dna:channel.dna,hasHistory:memory.length>0})).toEqual([]);
  const report={testType:saved?"saved DNA and saved plan":fixedBrief?"saved DNA with exact-rules fictional fixture; specialist handoff only, not fresh idea generation":"saved DNA with illustrative AI-generated story; no database writes; native packaging not tested",provider:brain.provider,model:brain.model,plan,crew};
  await writeFile("C:/Users/GHOST/Documents/Codex/2026-09-13/files-pasted-by-the-user-you/creator-team-live-review.json",JSON.stringify(report,null,2));
  console.log(`Reviewed ${plan.selectedTitle}; no posts, comments or project writes.`);
},260_000);
