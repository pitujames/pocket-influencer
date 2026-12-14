# Noted gaps: idea cards, source coverage and More ideas

Status: **Corrective implementation completed following the creator’s later explicit request.** See CREATOR_WORKFLOW_FIXES_2026-11-09.md. The original diagnostic below is historical. Fresh creative/model acceptance and unsupported public-platform research are not claimed complete.

## Creator feedback

- The new I need an idea answer view is missing the previous rich idea/evidence cards and original-video context.
- The supplied research screenshot lists six YouTube original-post links and no Instagram, Facebook, Threads or other-platform results.
- More ideas is missing from both the new ideas and research answer flows.
- The creator proposed putting Meta AI / Gemini / My API first, before location/format/platform and creative input. This was discussed, not implemented.

## Source-confirmed integration gaps

1. Home's new idea actions go to `src/components/AIWorkbench.tsx`, not the older `src/components/IdeaWorkspace.tsx` Radar interface. The older `/ideas` route still contains opportunity cards, View evidence, platform filters and a Load more control. Reorganizing the navigation did not integrate that behavior into the newer workbench.
2. Workbench idea choices render only when `workbenchIdeaChoices` recognizes exactly three numbered Markdown headings. They are not the old evidence-backed Radar cards. Other answer formats fall back to the text answer. The reported 2/5 section coverage is a checklist result, not successful creative/research acceptance.
3. `ResearchAnswerLinks` renders in the research task only. It extracts links supplied in the answer, rather than conducting research. Its URL parser supports direct YouTube, Instagram, Facebook, Threads, Pinterest and X permalinks. Therefore the component is not intrinsically YouTube-only, but the screenshot alone does not prove whether another-platform URL was supplied and rejected, filtered out, or absent.
4. The workbench context includes completed saved niche findings and `dna_research` records. Its automatic DNA public-video evidence is currently built using `findNicheVideos` / `src/research/niche-youtube.ts` and YouTube URLs. The API workbench uses saved context; it does not invoke the older multi-source Radar collection pipeline for fresh cross-platform research.
5. Older connected-source adapters have different capabilities: Instagram account history is not a public niche-wide Instagram video search. A social publishing/analytics connection does not establish public competitor-research coverage. Do not infer native Meta AI access from sign-in, or assume every platform returns niche/outlier evidence.
6. Workbench currently has no More ideas / More research results action. Its three-direction prompt, answer review and Develop action do not implement a non-repeating next batch, append-to-existing cards, research pagination or source-context continuity. This is a missing integration, not a quota error causing an otherwise implemented More button to disappear.

## Additional confirmed issue: topic match is being mistaken for format fit

The creator's next screenshot shows generic Thane food-review references (misal, Malvani food, local dishes) while their actual format is people-led food entertainment: subscriber/friend favourite spots, playful rivalry, games/dares, real reactions, a clear winner and bill stakes. They explicitly do not want to be redirected into a plain food-review channel.

Confirmed code behavior:

- `buildDiscoveryPlan` reduces this DNA to category `food` and prioritizes default `street food` / `local food` terms.
- `dnaResearchQueries` searches that primary topic plus location and also includes a separate food-challenge query when challenge DNA is detected. The challenge intent is present but not enforced across returned references.
- `researchTitleMatchesDNA` accepts any matching food/dish word for this category; it does not require evidence of participant interaction, challenge/dare mechanics, humour, stakes or payoff. Generic reviews therefore pass the relevance filter.
- Search labels and public metadata cannot establish that a video actually contains the creator's format. The screenshots are evidence of weak format relevance, not a reason to change the creator's Channel DNA.

Later correction should prioritize verified format-fit challenge/entertainment references in the main results, with plain food/place reviews separated as optional venue/background research. Relevant challenge mechanics may come from beyond Thane while the actual shoot location remains the creator's requested area. Separate direct format matches from adjacent inspiration, explain any adaptation, and explicitly report missing format evidence rather than filling the main feed with generic reviews. Do not require one exact English keyword as a substitute for inspecting the format. Do not silently change DNA, invent dares/winners or claim source footage was watched when only metadata was available.

**No implementation was performed for this additional feedback.**

## Consolidated later acceptance, not implemented

### Provider choice and setup guide — additional creator requirement

- Meta AI / Gemini / My API must appear first, before the creative request and location/format/platform controls.
- If the chosen route is not set up, its primary action must open a dedicated, short, provider-specific setup guide. Preserve the unsent brief and return to the same task after setup; do not lose work or send the request automatically.
- Meta AI/Gemini guide: supported Chrome Companion installation or detection, CreatorCrew in the same browser/profile, opening the chosen official assistant and the user's own sign-in, then a clearly scoped brief/selected-answer transfer check. Use existing text where possible; do not spend allowance just to check setup. Assistant sign-in, Pro entitlement, generation allowance and successful draft saving are separate from extension availability and must not be inferred from it.
- My API guide: existing secure provider/model/key settings, saved configuration status and a clear return to the task. Catalog/configuration checks are not proof of generation quota or a successful request. Do not expose secrets, activate a saved key or launch a paid test/fallback automatically.
- Display understandable evidence-based states such as Needs setup, Companion available / API configured, and Needs attention. Missing detection in the in-app browser is not proof that Chrome lacks the extension; explain the supported-browser next step. Never show an unverified Pro-connected or universally ready badge.
- The guide should show one next action at a time, a clear completion/remaining-check message and Back to my task. Keep technical/legacy connection-file instructions outside the main user path.

This is recorded as a requirement only; the creator has not asked to implement changes during this review.

- One clear provider selector first; truthful provider-specific action labels. Pro/Meta/Gemini continue through the supported user-operated assistant flow, API generation stays separately authorized.
- Ideas show useful cards with hook, payoff/filming, channel fit, originality/adaptation, and actual source/video links when evidence exists. Explicitly distinguish an original creative suggestion from evidence-backed research.
- Display platform-by-platform research coverage and missing-source reasons. Never present YouTube-only evidence as an all-platform search.
- More ideas/results adds a distinct next batch while retaining location, format, platform, DNA, reviewed evidence and existing results; reject repeats. It must not silently start a paid request or claim the assistant has run.
- Actual latest answers and requested filters must be inspected before asserting an exact cause for one saved draft. Reconcile whether an external link was absent, unsupported or filtered; do not manufacture original links.
- Test the actual visible result and meaningful handoffs, not only that routes render. Preserve existing ideas, selected projects and source history.

No source, stored answer, project, provider connection, API setting or deployment was changed by this diagnostic note. No model or research request was run.
