# CreatorCrew — new-user simplicity review, 3 November 2026

## Verdict

I would not choose the current full creative workflow for routine use. The home screen's four requested choices are a useful entry point, but the tasks behind them still require too many context switches and overlapping controls. The recent Companion cleanup removed old onboarding; it did not complete a simple end-to-end creator journey. Passing offline tests and anonymous deployment checks do not establish usability.

## Evidence boundary

Reviewed current saved source and the existing screenshots from local UI verification. Attempted a new fictional local walkthrough, but Browser Use timed out connecting to 127.0.0.1:3100; the resulting browser error document was blocked by URL policy. No alternate control surface, security change or denied authenticated production-origin access was used. The owned local server was stopped. This is a source-based task-flow review, not a fresh completed live A-to-Z user test. No application files, live data, permissions, deployments, models or public social actions were changed for this review.

## Most important findings

### 1. Companion plan handoff is not a completed plan — priority 1

The native-mode Plan empty state says to build a complete plan in the user's assistant and refresh. However, the currently exposed Companion review/handoff action writes an unapproved ai_team_brief; it does not write the master_plan artifact that PlanWorkspace needs to display its structured script, shot list and approval action. Opening Plan can lead back to the same Companion task. This is a functional gap and an expectation mismatch, not a spacing problem.

Evidence: src/components/PlanWorkspace.tsx (no-plan branch), src/app/actions/ai-workbench.ts (handoffAIWorkbenchAction), src/components/ReviewedTeamBrief.tsx.

Required outcome: a reviewed returned plan must either populate a validated, unapproved editable plan that can genuinely continue to the next stage, or the product must honestly expose it as notes with an explicit supported next step. Do not imply that refresh alone completes this conversion. Preserve factual review, ownership, schema validation and release approval.

### 2. The creator must coordinate the tools — priority 1

I have an idea routes to Hook Builder. Its Companion action saves a project, then opens another AI workspace. The user chooses/connects the brief, opens the extension, continues to Gemini, pastes/sends, selects the answer, returns it, accepts a preview, saves/reviews, chooses the exact answer and hands it off. They still need to know whether the result is notes, a structured hook, a plan or approved publishing copy.

Evidence: HomeHub.tsx, HookStudio.tsx, AIWorkbench.tsx, CompanionBridge.tsx, browser-extension/panel.html.

Required outcome: one visible project workspace with one current task and one next action. Preserve the user's idea, channel and results. The Pro transfer remains user-operated and honestly labelled; it cannot be marketed as an automatic consumer-subscription backend. Reduce repeated wording and combine safe internal draft steps; retain distinct confirmation for materially different data changes or public delivery.

### 3. Research asks the creator to assemble the result — priority 2

Discover mixes saved metadata references, reviewed findings, source leads, manual video forms, import, Companion analysis and separate Use this direction actions. Those distinctions are legitimate, but the current normal flow exposes much of the research process before a creator gets something practical.

Evidence: NicheDiscovery.tsx, DNAResearchFeed.tsx, IdeaWorkspace.tsx.

Required outcome: first show useful source-linked cards, each with what was observed, why it could matter, what evidence is missing, and one original adaptation. Keep hypothesis distinct from measured evidence and never fabricate a baseline/trend. Put advanced import and raw research fields behind More. Use a truthful empty state when evidence is insufficient.

### 4. Repeated entrances and technical labels — priority 2

Home cards, New menu, Ideas composer, Hook Builder, a central seven-task AI workspace, task handoff cards and sidebar workflow are multiple ways into overlapping work. Labels such as private team input, saved brief, comparison, assistant mode and coordinated team expose internal concepts. Plan can show a chosen team brief and a separate assistant handoff on the same screen.

Required outcome: Home retains exactly the user's four main choices and the three small setup cards below. Project pages show the active video and one next action. AI provider/extension setup lives in settings; details about comparison, schema, transport or team contracts remain secondary. Use creator language: Idea, Opening, Story, Shoot, Video, Post, Comments, Results.

### 5. Publishing is closer to a useful flow, but optional features interrupt it — priority 2

Copy → Prepare Story → Publish is explicit and protects approved delivery. However, Story is presented as a named middle step even where the creator only wants the reel; time guidance, AI team input, official-profile insertion, optional auto replies and share tools appear around the release. Auto replies may be unavailable while the interface describes their future capability.

Required outcome: default release review focuses on video, platforms, title/caption and time. Story is an optional choice within the review; unavailable delivery should state a short clear status and next action. Keep exact destination/visibility/content approval and uncertain-delivery duplicate protection. Distinguish suggested reply, delivered reply and actually running automatic replies.

## Proposed coherent experience (not implemented in this review)

Home keeps the four requested choices:

1. I need an idea → a small set of useful directions → choose one → same project workspace.
2. I have an idea → enter once → opening, first shot and story together → same project workspace.
3. Best outliers in my niche → source-linked examples + an original adaptation → use in same project workspace.
4. I need to post → upload → platform copy and optional announcement → exact release approval → delivery results.

Within a project: Create → Shoot/edit → Post → Comments/results. Only the current task is expanded. The creator should never need to understand which internal agent owns a section. Advanced API comparison remains optional. Saved projects, source links and explicit public-action protections are preserved.

## Acceptance before claiming simplicity

- A creator can start from each of the four Home choices without a walkthrough explaining internal terms.
- Entering an idea once is sufficient; context survives every return and refresh.
- An accepted plan actually opens in its promised editable format and can continue; no Companion/Plan loop.
- After returning a Pro answer, the app states what was saved and offers one meaningful next action.
- Posting a finished reel does not require learning research, plan contracts or Story automation.
- Missing capabilities give a concise actionable status rather than a wall of implementation caveats.
- Existing projects, user ownership, exact release approval and duplicate-delivery protection remain intact.
- Complete an observed user walkthrough before sign-off; today's source review alone is not that proof.
