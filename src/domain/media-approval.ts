/** An upload started for an older script cannot approve itself for a new one. */
export function uploadMatchesPlan(sourceArtifactId:string|undefined, latestPlan:{id:string;approved:boolean}|undefined) {
  return Boolean(sourceArtifactId && latestPlan?.approved && latestPlan.id===sourceArtifactId);
}

/** Re-check at read/publish time as well as upload completion. */
export function mediaMatchesPlan(media:{approved:boolean;payload:unknown}|undefined, plan:{id:string;approved:boolean}|undefined) {
  if(!media?.approved||!media.payload||typeof media.payload!=="object")return false;
  const source="sourceArtifactId" in media.payload?media.payload.sourceArtifactId:undefined;
  return uploadMatchesPlan(typeof source==="string"?source:undefined,plan);
}
