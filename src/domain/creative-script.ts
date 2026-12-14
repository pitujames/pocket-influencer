/** Plain-text contracts shared by the assistant, editor and filming workspace. */
export function scriptSections(text: string) {
  const result: Record<string, string> = {};
  let key = "",
    lines: string[] = [];
  const flush = () => {
    if (key) result[key] = lines.join("\n").trim();
  };
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*##\s+([^#]+?)\s*#*\s*$/);
    if (match) {
      flush();
      key = match[1].trim().toLowerCase();
      lines = [];
    } else lines.push(line);
  }
  flush();
  return result;
}
export const cleanSpoken = (value: string) =>
  value
    .trim()
    .replace(/^\s*(?:Spoken|Hook)\s*:\s*/i, "")
    .replace(/^[-*]\s+/, "")
    .replace(/^\*\*|\*\*$/g, "")
    .replace(/^[“"‘'`]|[”"’'`]$/g, "")
    .trim();
export function firstSpoken(value: string) {
  return cleanSpoken(value.split(/\r?\n/).find((line) => line.trim()) ?? "");
}
export const safeCreativeClip = (text: string, limit: number) =>
  text
    .toWellFormed()
    .replace(/\u0000/g, "")
    .slice(0, limit)
    .toWellFormed();
const seconds = (value: string) =>
  value.includes(":")
    ? value
        .split(":")
        .reduce((total, part) => total * 60 + Number(part), 0)
    : Number(value);
export type ScriptBeat = { start: number; end: number; text: string };
export function scriptBeats(text: string): ScriptBeat[] {
  const marks = [
    ...text.matchAll(
      /^\s*(?:[-*]\s*)?(\d{1,3}(?::\d{2})?(?:\.\d+)?)\s*(?:s|sec(?:onds?)?)?\s*[–—-]\s*(\d{1,3}(?::\d{2})?(?:\.\d+)?)\s*(?:s|sec(?:onds?)?)?\s*[:|·]\s*(.*)$/gim
    ),
  ];
  return marks.map((m, i) => ({
    start: seconds(m[1]),
    end: seconds(m[2]),
    text: (
      m[3] +
      text.slice(m.index! + m[0].length, marks[i + 1]?.index ?? text.length)
    ).trim(),
  }));
}
export function timingIssues(text: string, duration?: number) {
  const beats = scriptBeats(text);
  if (!beats.length)
    return [
      "Add timed beats so the opening, progression and payoff can be checked.",
    ];
  const issues: string[] = [];
  if (beats[0].start !== 0 || beats[0].end > 5)
    issues.push("Start at 0; earn attention in the first five seconds.");
  if (
    beats.some(
      (beat, i) => beat.end <= beat.start || (i > 0 && beat.start !== beats[i - 1].end)
    )
  )
    issues.push("Close gaps or overlaps in the story timeline.");
  if (duration && beats.at(-1)!.end !== duration)
    issues.push(`Finish the timeline at the selected ${duration} seconds.`);
  return issues;
}

export const viralScriptAlgorithmRules = `VIRAL SCRIPT RETENTION & ENGAGEMENT ALGORITHM (BATTLE-TESTED STANDARD):
1. [0-3s] INSTANT HOOK & PATTERN INTERRUPT:
   - Visual first: Frame 1 must show dramatic motion, conflict, food steam/sizzle, or unexpected prop before words finish.
   - Dialogue starts at 0s with the high-stakes premise in under 12 words.
   - Zero throat-clearing: "Aaj hum", "Hello dosto", "Welcome back", "In this video" are strictly banned.
2. [3-12s] GAME CONTRACT & EXPLICIT STAKES:
   - Establish the exact consensual rules, budget ceiling (₹500 street food ceiling for Nashik/Mumbai challenges), and clear consequence: loser pays the real bill on camera.
   - No fake drama; genuine friend banter and real agreed consequences.
3. [12-40s] RETENTION-LOCK PACING & MICRO-CURIOSITY GAPS:
   - Every 4-6 seconds, introduce a fresh beat, camera perspective shift, or escalating twist.
   - Round 1 sets the baseline banter -> Round 2 escalates tension (spicy multiplier, blind taste, or high-pressure countdown).
   - Visual cue for every beat: specify camera angle, phone height, action cut, and SFX/text cues. Never linger on dead air.
4. [40-52s] DECISIVE UNFILTERED PAYOFF:
   - The opening promise must be answered honestly on camera. Real reaction, real loser consequence executed.
   - Payoff must occur BEFORE any closing CTA.
5. [52-60s] PSYCHOLOGICAL SHARE & FOLLOW TRIGGERS (HIGH CONVERSION):
   - Share Trigger (Relatable Friend Challenge): Include a natural spoken line that compels tagging/sharing without spam (e.g., "Yeh video us dost ko share karo jo bina mirchi khaye paani maang leta hai!" or "Nashik ke us bhukkad dost ko tag karo jo...").
   - Follow Trigger (Viewer Choice / Next Episode Vote): Give a real reason to follow (e.g., "Agla challenge kahan shoot karein? Comment karo, best location visit karenge — follow kar lo taaki agla part miss na ho!").
   - Infinite Loop Scripting: For short-form vertical, design the final sentence so it connects seamlessly back into the first spoken word of beat 0.`;

export const creativeTeamRules = `Work as one coordinated creator team, not five unrelated outputs. Strategy owns audience/DNA fit; the hook editor challenges the promise; the director checks the available camera/resources; the story editor checks escalation, retention and payoff; the platform producer adapts release copy. Critique weak choices before returning one coherent brief. These are review roles in this request, not independent model tests or continuously running workers.
Every recommendation must point to a specific supplied idea, fact, reference or comparable saved observation. Preserve the creator's selected opening across the script, shot list, edit and release promise. Retention is an editorial intention, never a predicted metric. A scene should introduce a question, useful information, a real decision or an earned reaction. Cut on changed information/action; preserve reactions and comprehension rather than prescribing constant fast cuts.
For people-led food entertainment, explain who plays, simple consensual rules, agreed stakes, two or three escalating turns and what decides the winner. Unknown results stay conditional. Avoid unsafe speed/forced eating, food tampering or invented personal commitments. For other formats, keep their actual premise instead of adding a forced game.
Follow the VIRAL SCRIPT RETENTION & ENGAGEMENT ALGORITHM: 0-3s pattern interrupt, zero throat-clearing intro, clear consensual stakes with ₹500 budget ceiling, 4-6s micro-curiosity pacing, honest payoff before CTA, natural friend-tagging share trigger, and next-episode viewer-driven follow invitation with infinite loop ending.
Use natural channel language, truthful SEO and one relevant participation prompt when useful. A payoff must answer the opening before any optional CTA. Save/share value should be real utility or a recognisable audience relationship, not a stack of requests. Propose one learning experiment grounded in available evidence. Name one platform, the available metric, a fixed observation age and a comparable baseline at that same age and similar duration/format; if these are missing, request that evidence instead of fabricating it. A different video/concept compared with an old snapshot is observational, not a controlled test. Overlay plus a new spoken opening is more than one changed variable. Specific participant names, venue claims and prices require supplied evidence or explicit placeholder labels; missing retention, save/share or timing data stays unavailable. No algorithm weights, viral scores, audience-test claims, native music clearance or guaranteed reach.`;

export function inspectScriptRetentionAlgorithm(
  script: Array<{ time: string; dialogue: string; visual: string }>
): string[] {
  const issues: string[] = [];
  if (!script || !script.length) return ["Script must contain timed story beats."];

  // 1. Check opening beat for throat-clearing
  const opening = script[0];
  if (
    /\b(?:hello dosto|hey guys|welcome back|aaj hum baat karenge|in this video|namaste dosto)\b/i.test(
      opening.dialogue
    )
  ) {
    issues.push("Opening beat uses generic throat-clearing intro instead of an instant hook.");
  }

  // 2. Check for natural share / friend tagging trigger
  const hasShareOrTag = script.some((beat) =>
    /\b(?:share|bhejo|bhej|dost|tag|friend|kisko|kisiko|gang)\b/i.test(beat.dialogue)
  );
  if (!hasShareOrTag) {
    issues.push("Script is missing a psychological friend-tagging or share invitation.");
  }

  // 3. Check for engagement / follow / next-episode prompt
  const hasEngagementOrFollow = script.some((beat) =>
    /\b(?:comment|follow|agla|next|part|kaunsa|konsa|subscribe|vote|batao)\b/i.test(
      beat.dialogue
    )
  );
  if (!hasEngagementOrFollow) {
    issues.push("Script is missing an audience engagement or next-episode follow trigger.");
  }

  return issues;
}
