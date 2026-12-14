export const STAGES = ["foundation", "idea", "plan", "edit", "publish", "engage", "learn"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  foundation: "Foundation", idea: "Idea", plan: "Plan", edit: "Edit",
  publish: "Publish", engage: "Engage", learn: "Learn",
};

export function stageProgress(stage: Stage) {
  const index = STAGES.indexOf(stage);
  return { index, percent: Math.round((index / (STAGES.length - 1)) * 100), next: STAGES[index + 1] ?? null };
}

export function canEnterStage(current: Stage, target: Stage) {
  return STAGES.indexOf(target) <= STAGES.indexOf(current) + 1;
}

export function projectProgress(stage:Stage,direct=false){
  if(!direct)return stageProgress(stage).percent;
  const steps:Stage[]=["edit","publish","engage","learn"];
  return Math.max(0,Math.round((steps.indexOf(stage)/(steps.length-1))*100));
}
