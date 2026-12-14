import Link from "next/link";
import type { OwnedWorkerReadiness } from "@/data/worker-readiness";
import { displayTime } from "@/domain/display-time";

export function WorkerReadiness({ workers }: { workers: OwnedWorkerReadiness }) {
  if (!workers.length) return <article className="surface"><span className="readiness-label">Background checks</span><h2>Add your channel first</h2><Link href="/foundation">Set up Channel DNA</Link></article>;
  return workers.map(worker => <article className="surface" key={worker.channelId} aria-label={`Background checks for ${worker.channelName}`}>
    <span className="readiness-label">Background checks · {worker.channelName}</span>
    <h2>Comment replies</h2><p><strong>{worker.comments.ready ? "Comment checks running" : worker.comments.message}</strong></p>
    {worker.comments.lastCompletedAt && <p>Last completed comment check: {displayTime(worker.comments.lastCompletedAt)}</p>}
    <p>Your enabled videos keep their own reply rules and end dates. A completed check is not proof every comment has been answered.</p>
    <Link href="/settings/automation">Comment background setup →</Link>
    <h2>Scheduled posts</h2><p><strong>{worker.posting.ready ? "Posting worker connected" : worker.posting.message}</strong></p>
    {worker.posting.lastCompletedAt && <p>Last completed posting check: {displayTime(worker.posting.lastCompletedAt)}</p>}
    <p>Posting has a separate connection. A healthy comment worker cannot publish a scheduled video. Each release still needs its own approval and platform confirmation.</p>
    <Link href="/settings/scheduler">Posting scheduler setup →</Link>
    <small className="readiness-note">Stored status only. Opening this page starts no sync, AI request or delivery.</small>
  </article>);
}
