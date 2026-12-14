// Dependency-free structural preflight, not a replacement for server validation.
// These fixed required-field lists are checked against the authoritative Zod
// contracts in tests. No schema supplied by a model is executed or trusted.
export const PRIVATE_WRITE_FIELDS = Object.freeze({
  creatorcrew_save_idea: ["requestId", "title", "idea", "dnaUpdatedAt"],
  creatorcrew_save_plan: ["requestId", "projectId", "expectedRevision", "dnaUpdatedAt", "plan"],
  creatorcrew_save_reply_draft: ["commentId", "expectedDraft", "reply"],
  creatorcrew_save_research: ["requestId", "dnaUpdatedAt", "findings"],
});
export const PLAN_REQUIRED_FIELDS = Object.freeze([
  "audienceStrategy", "promise", "language", "hookOptions", "selectedHook", "titleOptions", "selectedTitle",
  "script", "shoot", "edit", "packages", "evidenceIds", "timing", "seo", "engagement",
]);
const platforms = ["youtube", "instagram", "facebook", "threads", "pinterest", "snapchat"];
const uuid = /^(?:[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
const iso = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

/** Returns a safe field-only error, or null. Never performs I/O or mutates input. */
export function privateWriteInputError(name, input) {
  if (!Object.hasOwn(PRIVATE_WRITE_FIELDS, name)) return null;
  const issues = [];
  const add = (path, rule) => { if (issues.length < 8) issues.push(`${path}: ${rule}`); };
  const record = (value, path, required) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) { add(path, "must be an object"); return false; }
    for (const key of required) if (!Object.hasOwn(value, key) || value[key] === undefined) add(`${path}.${key}`, "required");
    return true;
  };
  const text = (value, path, min = 0, max = Infinity, trim = false) => {
    if (typeof value !== "string") add(path, "must be a string");
    else if ((trim ? value.trim() : value).length < min || (trim ? value.trim() : value).length > max) add(path, `must contain ${min}–${max === Infinity ? "unlimited" : max} characters`);
  };
  const integer = (value, path, min) => { if (!Number.isSafeInteger(value) || value < min) add(path, `must be an integer >= ${min}`); };
  const bool = (value, path) => { if (typeof value !== "boolean") add(path, "must be a boolean"); };
  const enumeration = (value, path, allowed) => { if (!allowed.includes(value)) add(path, "must use a value from the contract"); };
  const identifier = (value, path) => { if (typeof value !== "string" || !uuid.test(value)) add(path, "must be a UUID"); };
  const datetime = (value, path) => {
    if (typeof value !== "string" || !iso.test(value) || !Number.isFinite(Date.parse(value)) || new Date(`${value.slice(0, 10)}T00:00:00Z`).toISOString().slice(0, 10) !== value.slice(0, 10)) add(path, "must be an ISO timestamp with timezone");
  };
  const list = (value, path, min, max, inspect) => {
    if (!Array.isArray(value)) { add(path, "must be an array"); return; }
    if (value.length < min || value.length > max) add(path, min === max ? `must contain ${min} items` : `must contain ${min}–${max === Infinity ? "unlimited" : max} items`);
    value.forEach((item, index) => inspect(item, `${path}[${index}]`));
  };
  const texts = (value, path, min = 0, max = Infinity, itemMin = 0, itemMax = Infinity) => list(value, path, min, max, (item, at) => text(item, at, itemMin, itemMax));
  const textFields = (value, path, fields, min = 0, max = Infinity, trim = false) => {
    if (record(value, path, fields)) for (const key of fields) text(value[key], `${path}.${key}`, min, max, trim);
  };
  const specialistText = (value, path) => text(value, path, 5, 900, true);
  const inspectCrew = (crew, path) => {
    if (!record(crew, path, ["strategy", "director", "editor", "manager", "learnedFrom"])) return;
    const strategy = crew.strategy;
    if (record(strategy, `${path}.strategy`, ["audiencePromise", "whyWatch", "growthFocus", "thumbnail", "experiment"])) {
      for (const key of ["audiencePromise", "whyWatch", "growthFocus"]) specialistText(strategy[key], `${path}.strategy.${key}`);
      const thumbnail = strategy.thumbnail;
      if (record(thumbnail, `${path}.strategy.thumbnail`, ["frame", "text", "curiosity"])) {
        specialistText(thumbnail.frame, `${path}.strategy.thumbnail.frame`); text(thumbnail.text, `${path}.strategy.thumbnail.text`, 0, 60); specialistText(thumbnail.curiosity, `${path}.strategy.thumbnail.curiosity`);
      }
      textFields(strategy.experiment, `${path}.strategy.experiment`, ["hypothesis", "change", "measure", "comparison"], 5, 900, true);
    }
    const director = crew.director;
    if (record(director, `${path}.director`, ["beforeShoot", "beats", "backup"])) {
      list(director.beforeShoot, `${path}.director.beforeShoot`, 2, 5, specialistText); specialistText(director.backup, `${path}.director.backup`);
      list(director.beats, `${path}.director.beats`, 4, 24, (beat, at) => { if (record(beat, at, ["beat", "action", "camera", "audio"])) { integer(beat.beat, `${at}.beat`, 0); for (const key of ["action", "camera", "audio"]) specialistText(beat[key], `${at}.${key}`); } });
    }
    const editor = crew.editor;
    if (record(editor, `${path}.editor`, ["beats", "finalChecks"])) {
      list(editor.finalChecks, `${path}.editor.finalChecks`, 3, 6, specialistText);
      list(editor.beats, `${path}.editor.beats`, 4, 24, (beat, at) => { if (record(beat, at, ["beat", "keep", "cut", "sound", "screenText", "attentionRisk"])) { integer(beat.beat, `${at}.beat`, 0); text(beat.screenText, `${at}.screenText`, 0, 150); for (const key of ["keep", "cut", "sound", "attentionRisk"]) specialistText(beat[key], `${at}.${key}`); } });
    }
    const manager = crew.manager;
    if (record(manager, `${path}.manager`, ["nextMove", "checkpoints", "distribution", "afterPublish"])) {
      specialistText(manager.nextMove, `${path}.manager.nextMove`);
      list(manager.checkpoints, `${path}.manager.checkpoints`, 4, 7, (item, at) => { if (record(item, at, ["owner", "action", "doneWhen"])) { enumeration(item.owner, `${at}.owner`, ["creator", "director", "editor", "seo", "community"]); specialistText(item.action, `${at}.action`); specialistText(item.doneWhen, `${at}.doneWhen`); } });
      list(manager.distribution, `${path}.manager.distribution`, 6, 10, (item, at) => { if (record(item, at, ["platform", "format", "purpose", "cut", "when", "timingBasis"])) { enumeration(item.platform, `${at}.platform`, platforms); enumeration(item.format, `${at}.format`, ["video", "short", "reel", "story", "post", "pin"]); enumeration(item.timingBasis, `${at}.timingBasis`, ["audience_data", "experiment"]); for (const key of ["purpose", "cut", "when"]) specialistText(item[key], `${at}.${key}`); } });
      list(manager.afterPublish, `${path}.manager.afterPublish`, 2, 5, specialistText);
    }
    list(crew.learnedFrom, `${path}.learnedFrom`, 0, 12, identifier);
  };
  const inspectPlan = plan => {
    const at = "input.plan";
    if (!record(plan, at, PLAN_REQUIRED_FIELDS)) return;
    text(plan.promise, `${at}.promise`, 10); text(plan.language, `${at}.language`, 2);
    for (const key of ["hookOptions", "titleOptions"]) texts(plan[key], `${at}.${key}`, 3, 5, 5);
    for (const key of ["selectedHook", "selectedTitle"]) text(plan[key], `${at}.${key}`, 5);
    list(plan.script, `${at}.script`, 4, 24, (item, path) => textFields(item, path, ["time", "dialogue", "visual"]));
    list(plan.shoot, `${at}.shoot`, 4, Infinity, (item, path) => { if (record(item, path, ["order", "shot", "camera", "audio", "purpose"])) { integer(item.order, `${path}.order`, 1); for (const key of ["shot", "camera", "audio", "purpose"]) text(item[key], `${path}.${key}`); } });
    if (record(plan.edit, `${at}.edit`, ["pacing", "subtitles", "music", "sfx"])) { for (const key of ["pacing", "subtitles", "music"]) text(plan.edit[key], `${at}.edit.${key}`); texts(plan.edit.sfx, `${at}.edit.sfx`); }
    list(plan.packages, `${at}.packages`, 6, 6, (item, path) => {
      if (!record(item, path, ["platform", "title", "hook", "caption", "keywords", "hashtags", "cta", "sourceArtifactId"])) return;
      enumeration(item.platform, `${path}.platform`, platforms);
      for (const key of ["title", "hook", "caption", "cta", "sourceArtifactId"]) text(item[key], `${path}.${key}`);
      if (item.description !== undefined) text(item.description, `${path}.description`);
      texts(item.keywords, `${path}.keywords`); texts(item.hashtags, `${path}.hashtags`);
    });
    texts(plan.evidenceIds, `${at}.evidenceIds`);
    const audience = plan.audienceStrategy;
    if (record(audience, `${at}.audienceStrategy`, ["watch", "save", "share", "experiment"])) {
      textFields(audience.watch, `${at}.audienceStrategy.watch`, ["hookReason", "progression", "payoff"], 8, 500);
      if (record(audience.save, `${at}.audienceStrategy.save`, ["applicable", "reason", "usefulMoment"])) { bool(audience.save.applicable, `${at}.audienceStrategy.save.applicable`); text(audience.save.reason, `${at}.audienceStrategy.save.reason`, 8, 500); text(audience.save.usefulMoment, `${at}.audienceStrategy.save.usefulMoment`, 0, 500); }
      if (record(audience.share, `${at}.audienceStrategy.share`, ["recipient", "reason", "moment"])) { text(audience.share.recipient, `${at}.audienceStrategy.share.recipient`, 3, 200); text(audience.share.reason, `${at}.audienceStrategy.share.reason`, 8, 500); text(audience.share.moment, `${at}.audienceStrategy.share.moment`, 5, 500); }
      textFields(audience.experiment, `${at}.audienceStrategy.experiment`, ["change", "measure"], 8, 500);
    }
    const timing = plan.timing;
    if (record(timing, `${at}.timing`, ["trendStatus", "trendReason", "confidence", "basis", "basisLabel", "shootBy", "publishBy", "recommendedPublishAt", "timezone", "platformSlots", "dailyReminder"])) {
      enumeration(timing.trendStatus, `${at}.timing.trendStatus`, ["rising", "active", "stable", "fading", "evergreen", "unknown"]); enumeration(timing.confidence, `${at}.timing.confidence`, ["low", "medium", "high"]); enumeration(timing.basis, `${at}.timing.basis`, ["channel_history", "source_evidence", "audience_estimate"]);
      text(timing.trendReason, `${at}.timing.trendReason`, 10); text(timing.basisLabel, `${at}.timing.basisLabel`, 5); text(timing.timezone, `${at}.timing.timezone`, 3);
      for (const key of ["shootBy", "publishBy", "recommendedPublishAt"]) datetime(timing[key], `${at}.timing.${key}`);
      list(timing.platformSlots, `${at}.timing.platformSlots`, 6, 6, (item, path) => { if (record(item, path, ["platform", "day", "time", "reason"])) { enumeration(item.platform, `${path}.platform`, platforms); text(item.day, `${path}.day`, 3); text(item.time, `${path}.time`, 3); text(item.reason, `${path}.reason`, 8); } });
      if (record(timing.dailyReminder, `${at}.timing.dailyReminder`, ["time", "message"])) { text(timing.dailyReminder.time, `${at}.timing.dailyReminder.time`, 3); text(timing.dailyReminder.message, `${at}.timing.dailyReminder.message`, 8); }
    }
    const seo = plan.seo;
    if (record(seo, `${at}.seo`, ["searchIntent", "primaryKeyword", "keywordPlan", "channelKeyword", "seriesName", "brandedHashtags", "usageRule"])) {
      text(seo.searchIntent, `${at}.seo.searchIntent`, 8); text(seo.usageRule, `${at}.seo.usageRule`, 10);
      for (const key of ["primaryKeyword", "channelKeyword", "seriesName"]) text(seo[key], `${at}.seo.${key}`, 2);
      texts(seo.brandedHashtags, `${at}.seo.brandedHashtags`, 1, 3, 2);
      list(seo.keywordPlan, `${at}.seo.keywordPlan`, 4, 10, (item, path) => { if (record(item, path, ["keyword", "role", "priority"])) { text(item.keyword, `${path}.keyword`, 2); enumeration(item.role, `${path}.role`, ["discovery", "context", "brand", "series"]); enumeration(item.priority, `${path}.priority`, ["high", "medium", "low"]); } });
    }
    const engagement = plan.engagement;
    if (record(engagement, `${at}.engagement`, ["scriptLine", "scriptPlacement", "intent", "matchSignals", "replyGoal", "sampleReply", "dmGuidance", "mode"])) {
      for (const key of ["scriptLine", "intent", "sampleReply"]) text(engagement[key], `${at}.engagement.${key}`, 5);
      for (const key of ["replyGoal", "dmGuidance"]) text(engagement[key], `${at}.engagement.${key}`, 8);
      text(engagement.scriptPlacement, `${at}.engagement.scriptPlacement`, 3); texts(engagement.matchSignals, `${at}.engagement.matchSignals`, 3, 10, 2); enumeration(engagement.mode, `${at}.engagement.mode`, ["draft_only"]);
    }
    if (plan.crew !== undefined) inspectCrew(plan.crew, `${at}.crew`);
    if (plan.reviewWarnings !== undefined) texts(plan.reviewWarnings, `${at}.reviewWarnings`, 0, 60);
    if (plan.teamPending !== undefined) bool(plan.teamPending, `${at}.teamPending`);
  };

  const fields = PRIVATE_WRITE_FIELDS[name];
  if (record(input, "input", fields)) {
    if (Object.keys(input).some(key => !fields.includes(key))) add("input", "contains unsupported fields; use only the contract fields");
    if (name === "creatorcrew_save_idea") {
      identifier(input.requestId, "input.requestId"); text(input.title, "input.title", 5, 160, true); text(input.idea, "input.idea", 20, 6000, true); datetime(input.dnaUpdatedAt, "input.dnaUpdatedAt");
    } else if (name === "creatorcrew_save_plan") {
      identifier(input.requestId, "input.requestId"); identifier(input.projectId, "input.projectId"); integer(input.expectedRevision, "input.expectedRevision", 1); datetime(input.dnaUpdatedAt, "input.dnaUpdatedAt"); inspectPlan(input.plan);
    } else if(name === "creatorcrew_save_research") {
      identifier(input.requestId,"input.requestId");datetime(input.dnaUpdatedAt,"input.dnaUpdatedAt");
      const sample=(value,path)=>{if(record(value,path,["url","creator","publishedAt","capturedAt","views","format"])){
        text(value.url,`${path}.url`,10,500,true);text(value.creator,`${path}.creator`,1,100,true);datetime(value.publishedAt,`${path}.publishedAt`);datetime(value.capturedAt,`${path}.capturedAt`);if(value.views!==null)integer(value.views,`${path}.views`,0);enumeration(value.format,`${path}.format`,["short","long"]);
      }};
      list(input.findings,"input.findings",1,6,(finding,path)=>{if(record(finding,path,["kind","title","video","followers","nicheFit","observed","reachHypothesis","adaptation","sampleHook","experiment","comparisons","reviewed"])){
        enumeration(finding.kind,`${path}.kind`,["trend","outlier"]);text(finding.title,`${path}.title`,3,160,true);text(finding.nicheFit,`${path}.nicheFit`,10,1200,true);
        for(const key of ["observed","reachHypothesis","adaptation","experiment"])text(finding[key],`${path}.${key}`,0,1200,true);text(finding.sampleHook,`${path}.sampleHook`,0,350,true);
        if(finding.followers!==null)integer(finding.followers,`${path}.followers`,0);if(finding.reviewed!==true)add(`${path}.reviewed`,"must be creator reviewed");sample(finding.video,`${path}.video`);list(finding.comparisons,`${path}.comparisons`,0,12,sample);
      }});
    } else {
      identifier(input.commentId, "input.commentId"); if (input.expectedDraft !== null) text(input.expectedDraft, "input.expectedDraft"); text(input.reply, "input.reply", 1, 1000, true);
    }
  }
  if (!issues.length) return null;
  return `Input not sent; nothing was saved. ${issues.join("; ")}. Read creatorcrew_contract with format=paged if needed, complete the reviewed draft, and ask before saving. Do not send empty/probe writes or switch to another tool after a denied write.`;
}
