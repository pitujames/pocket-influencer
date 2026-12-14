import "server-only";
import {and,desc,eq,sql} from "drizzle-orm";
import {db,databaseConfigured} from "@/db/client";
import {accounts,channels,jobs,performanceSnapshots,platformConnections,projects,publications} from "@/db/schema";
import {analyticsPlatforms,postingTimeEvidence,channelTimezone,type TimingSample} from "@/domain/channel-intelligence";
import {channelPerformance,type ChannelPerformance} from "@/domain/channel-performance";
import {readSyncReport} from "@/domain/insight-sync";
import {hasGoogleScope} from "@/domain/google-scopes";
import {generateChannelAudit,type ChannelDiagnosticReport} from "@/domain/channel-audit";

/** A bounded, channel-owned read model. Never reads tokens, grants access or queries providers. */
export async function loadChannelIntelligence(userId:string,channelId?:string){
  if(!databaseConfigured)return null;
  const [channel]=await db.select({id:channels.id,name:channels.name,dna:channels.dna,updatedAt:channels.updatedAt}).from(channels)
    .where(channelId?and(eq(channels.id,channelId),eq(channels.userId,userId)):eq(channels.userId,userId)).orderBy(desc(channels.updatedAt)).limit(1);
  if(!channel)return null;
  const [google,connections,posts,snapshots,reports,inventory]=await Promise.all([
    db.select({scope:accounts.scope}).from(accounts).where(and(eq(accounts.userId,userId),eq(accounts.providerId,"google"))).limit(1),
    db.select({platform:platformConnections.platform,status:platformConnections.status,verifiedAt:platformConnections.verifiedAt,scopes:platformConnections.scopes}).from(platformConnections).where(eq(platformConnections.channelId,channel.id)),
    db.select({id:publications.id,platform:publications.platform,projectId:projects.id,title:projects.title,publishedAt:publications.publishedAt,externalPostId:publications.externalPostId,url:publications.externalUrl}).from(publications).innerJoin(projects,eq(publications.projectId,projects.id)).where(and(eq(projects.channelId,channel.id),eq(publications.status,"published"))).orderBy(sql`${publications.publishedAt} desc nulls last`,desc(publications.createdAt)).limit(120),
    db.select({publicationId:publications.id,externalPostId:publications.externalPostId,platform:publications.platform,projectId:projects.id,projectTitle:projects.title,publishedAt:publications.publishedAt,capturedAt:performanceSnapshots.capturedAt,metrics:performanceSnapshots.metrics,sourceStatus:performanceSnapshots.sourceStatus}).from(performanceSnapshots).innerJoin(publications,eq(performanceSnapshots.publicationId,publications.id)).innerJoin(projects,eq(publications.projectId,projects.id)).where(eq(projects.channelId,channel.id)).orderBy(desc(performanceSnapshots.capturedAt)).limit(400),
    db.select({projectId:jobs.projectId,output:jobs.output,updatedAt:jobs.updatedAt}).from(jobs).innerJoin(projects,eq(jobs.projectId,projects.id)).where(and(eq(projects.channelId,channel.id),eq(jobs.type,"analytics_sync_status"))).orderBy(desc(jobs.updatedAt)).limit(40),
    db.select({platform:publications.platform,records:sql<number>`count(*)::int`,videos:sql<number>`count(distinct coalesce(nullif(${publications.externalPostId},''),${publications.id}::text))::int`}).from(publications).innerJoin(projects,eq(projects.id,publications.projectId)).where(and(eq(projects.channelId,channel.id),eq(publications.status,"published"))).groupBy(publications.platform),
  ]);
  const timezone=channelTimezone(channel.dna);
  const samples:TimingSample[]=snapshots.map(row=>({...row,publishedAt:row.publishedAt?.toISOString()??null,capturedAt:row.capturedAt.toISOString(),metrics:row.metrics}));
  const platforms=analyticsPlatforms.map(platform=>{
    const connection=connections.find(item=>item.platform===platform),scope=google[0]?.scope??"";
    const connected=platform==="youtube"?hasGoogleScope(scope,"https://www.googleapis.com/auth/youtube.readonly"):connection?.status==="connected";
    const ownPosts=posts.filter(post=>post.platform===platform),video=ownPosts[0],counts=inventory.find(row=>row.platform===platform);
    // Select the public video first, then its snapshot. A sync of an old video
    // must never replace the latest video's identity or be labelled an account total.
    const matches=(sample:Pick<TimingSample,"platform"|"publicationId"|"externalPostId">)=>sample.platform===platform&&video&&(sample.publicationId===video.id||Boolean(video.externalPostId&&sample.externalPostId===video.externalPostId));
    const latest=samples.find(matches),latestRow=snapshots.find(matches);
    const check=reports.flatMap(row=>{if(!video||row.projectId!==video.projectId)return [];const report=readSyncReport(row.output);const item=report?.platforms.find(item=>item.platform===platform);return item?[{...item,checkedAt:report!.checkedAt}]:[];}).at(0)??null;
    const availableMetrics=[...new Set(samples.filter(sample=>sample.platform===platform).slice(0,20).flatMap(sample=>Object.keys(sample.metrics).filter(key=>typeof sample.metrics[key]==="number")))].slice(0,16);
    const performance=channelPerformance(posts.map(post=>({...post,publishedAt:post.publishedAt?.toISOString()??null})),samples,platform);
    const item={platform,connection:connected?"connected":connection?.status??"not_connected",publishedPosts:Number(counts?.records??0),importedVideos:Number(counts?.videos??0),lastCapturedAt:latest?.capturedAt??null,
      freshness:latest?Date.now()-Date.parse(latest.capturedAt)>86_400_000?"stale":"recent":"missing",availableMetrics,lastCheck:check,latestMetrics:latest?.metrics??{},lastMetricProject:latestRow?{id:latestRow.projectId,title:latestRow.projectTitle}:null,
      selectedVideo:video?{id:video.projectId,title:video.title,url:video.url,publishedAt:video.publishedAt?.toISOString()??null}:null,
      accountTotals:{status:"not_imported" as const,reason:"Account-wide totals and their reporting period are not imported here. Open the native dashboard for that report."},
      advanced:platform==="youtube"?hasGoogleScope(scope,"https://www.googleapis.com/auth/yt-analytics.readonly")?latest?.sourceStatus.match(/advanced:([\w_]+)/)?.[1]??"not_checked":"permission_missing":null,
      timing:postingTimeEvidence(samples,platform,timezone),
      nativeUrl:platform==="youtube"?"https://studio.youtube.com/":platform==="instagram"?"https://www.instagram.com/accounts/insights/":platform==="facebook"?"https://business.facebook.com/latest/insights":"https://www.threads.com/insights",
      latestProject:ownPosts[0]?{id:ownPosts[0].projectId,title:ownPosts[0].title}:null};
    return {...item,health:performance} as typeof item & {health?:ChannelPerformance};
  });
  const audit: ChannelDiagnosticReport = generateChannelAudit(
    {
      name: channel.name,
      niche: channel.dna.niche,
      audience: channel.dna.audience,
      languages: channel.dna.languages,
      regions: channel.dna.regions,
    },
    posts.map((post) => ({ ...post, publishedAt: post.publishedAt?.toISOString() ?? null })),
    samples
  );
  return {channel:{id:channel.id,name:channel.name,niche:channel.dna.niche,audience:channel.dna.audience,languages:channel.dna.languages,regions:channel.dna.regions,updatedAt:channel.updatedAt.toISOString()},timezone,
    timezoneNotice:timezone==="UTC"?"Timezone is unconfirmed; UTC is shown, not assumed local peak hours.":"Times shown in Asia/Kolkata.",platforms,
    audit: audit as ChannelDiagnosticReport | undefined,
    refreshProjects:[...new Set([...platforms.flatMap(platform=>platform.latestProject?[platform.latestProject.id]:[]),...posts.map(post=>post.projectId)])].slice(0,4),
    agentRules:"Use this channel's current DNA, platform-scoped metrics and capture times. No online-audience heatmap is supplied. Missing permissions/data are blockers, not zero metrics. Posting windows are experiments only; do not invent a best time or open/repair native accounts, activate APIs, change security or spend money. Research titles/public views do not prove retention or reach causes."};
}
