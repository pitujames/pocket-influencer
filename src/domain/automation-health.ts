export const DELIVERY_JOB_TYPES = ["publish_attempt", "scheduled_publish", "release_story", "requested_link_dm", "post_reply", "auto_reply_test"];
export const STALE_DELIVERY_MS = 10 * 60_000;
export type Heartbeat = {status:string;updatedAt:Date;output?:Record<string,unknown>|null};
export type JobCount = {type:string;status:string;count:number};
export type PublicationCount = {status:string;count:number};

/** Request receipt alone is not evidence that the background work completed. */
export function completedHeartbeat(beat:Heartbeat|undefined,now=Date.now()) {
  const value=beat?.output?.completedAt;
  const at=typeof value==="string"?Date.parse(value):NaN;
  return Boolean(beat?.status==="connected"&&Number.isFinite(at)&&at<=now+60_000&&now-at<15*60_000);
}

export function automationHealth(input:{beat?:Heartbeat;recent:JobCount[];unresolved:JobCount[];unresolvedPublications?:PublicationCount[];paused:boolean;now?:number}) {
  const heartbeatFresh=completedHeartbeat(input.beat,input.now);
  const unresolvedCount=input.unresolved.reduce((sum,row)=>sum+Number(row.count),0);
  const unresolvedPublications=input.unresolvedPublications??[];
  const unresolvedPublicationCount=unresolvedPublications.reduce((sum,row)=>sum+Number(row.count),0);
  const alerts=[...(input.paused?["AUTOMATION_PAUSED"]:[]),...(!heartbeatFresh?["WORKER_COMPLETION_STALE"]:[]),...(unresolvedCount?["DELIVERY_REVIEW_REQUIRED"]:[]),...(unresolvedPublicationCount?["POST_REVIEW_REQUIRED"]:[])];
  return {heartbeatFresh,lastHeartbeatAt:typeof input.beat?.output?.completedAt==="string"?input.beat.output.completedAt:null,
    paused:input.paused,needsAttention:alerts.length>0,alerts,unresolvedCount,
    unresolvedDeliveries:input.unresolved,unresolvedPublicationCount,unresolvedPublications,deliveriesLast24Hours:input.recent};
}
