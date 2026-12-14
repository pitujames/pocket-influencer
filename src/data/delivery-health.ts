import "server-only";
import {and,eq,inArray,lt,or,sql} from "drizzle-orm";
import {jobs,publications} from "@/db/schema";
import {DELIVERY_JOB_TYPES,STALE_DELIVERY_MS} from "@/domain/automation-health";
import {LATE_LIMIT_MS,SCHEDULE_JOB} from "@/domain/scheduled-release";

// Read-only evidence: a stopped worker must not be needed to expose its own
// stalled sends. These predicates never unlock a retry or call a provider.
export function unresolvedDeliveryJobs(now=new Date()){
  const stale=new Date(now.getTime()-STALE_DELIVERY_MS);
  return or(and(inArray(jobs.type,DELIVERY_JOB_TYPES),or(
    inArray(jobs.status,["failed","needs_review"]),
    and(inArray(jobs.status,["sending","processing","running"]),lt(jobs.updatedAt,stale)),
  )),and(eq(jobs.type,SCHEDULE_JOB),or(
    inArray(jobs.status,["failed","needs_review","missed"]),
    and(inArray(jobs.status,["preparing","checking","sending"]),lt(jobs.updatedAt,stale)),
    and(inArray(jobs.status,["pending","processing","ready","native_scheduled"]),lt(jobs.updatedAt,stale),sql`${jobs.input}->>'publishAt' <= ${new Date(now.getTime()-LATE_LIMIT_MS).toISOString()}`),
  )));
}

export function unresolvedMainPosts(now=new Date()){
  return or(inArray(publications.status,["failed","needs_review"]),
    and(inArray(publications.status,["uploading"]),lt(publications.updatedAt,new Date(now.getTime()-STALE_DELIVERY_MS))),
    and(inArray(publications.status,["scheduled","scheduled_pending","scheduled_processing","scheduled_ready","scheduled_native_pending"]),lt(publications.scheduledFor,new Date(now.getTime()-LATE_LIMIT_MS)),lt(publications.updatedAt,new Date(now.getTime()-STALE_DELIVERY_MS))));
}
