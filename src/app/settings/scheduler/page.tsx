import Link from "next/link";
import { eq } from "drizzle-orm";
import { currentUser } from "@/lib/current-user";
import { db, databaseConfigured } from "@/db/client";
import { channels } from "@/db/schema";
import { scheduleAccessStatus } from "@/automation/schedule-access";
import { PostingSchedulerSetup } from "@/components/PostingSchedulerSetup";
export default async function SchedulerSettings() {
  const user = await currentUser();
  if (!user || !databaseConfigured) return <main className="content"><h1>Cloud posting scheduler</h1><Link href="/login">Sign in</Link></main>;
  const owned = await db.select({ id: channels.id, name: channels.name }).from(channels).where(eq(channels.userId, user.id));
  if (!owned.length) return <main className="content"><h1>Add your channel first.</h1><Link href="/foundation">Set up your channel</Link></main>;
  return <PostingSchedulerSetup channels={owned} initial={await scheduleAccessStatus(owned[0].id)} />;
}
