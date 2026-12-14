import {notFound} from "next/navigation";
import {ChannelAnalytics} from "@/components/ChannelAnalytics";
import {analyticsPlatforms,postingTimeEvidence} from "@/domain/channel-intelligence";
import {generateChannelAudit} from "@/domain/channel-audit";
import type {loadChannelIntelligence} from "@/data/channel-intelligence";
import "../../analytics/analytics.css";
export default function AnalyticsPreview(){
  if(process.env.NODE_ENV!=="development"||process.env.CREATOR_LOCAL_PREVIEW!=="1"||process.env.VERCEL)notFound();
  const channelInfo = {id:"00000000-0000-4000-8000-000000000001",name:"FICTIONAL FOOD SHOW",niche:"Fictional local food & stories",audience:"Illustrative local audience",languages:["Hinglish"],regions:["Thane"],updatedAt:new Date().toISOString()};
  const data:NonNullable<Awaited<ReturnType<typeof loadChannelIntelligence>>>={
    channel: channelInfo,
    timezone:"Asia/Kolkata",
    timezoneNotice:"Times shown in Asia/Kolkata.",
    refreshProjects:[],
    agentRules:"Fictional fixture only",
    audit: generateChannelAudit(channelInfo, [], []),
    platforms:analyticsPlatforms.map(platform=>({platform,connection:"connected",publishedPosts:3,importedVideos:3,selectedVideo:null,accountTotals:{status:"not_imported",reason:"Native account report not imported."},lastCapturedAt:new Date().toISOString(),freshness:"recent",availableMetrics:["views","likes"],latestMetrics:{views:0,likes:4},lastMetricProject:{id:"00000000-0000-4000-8000-000000000002",title:"Fictional example video"},lastCheck:null,advanced:platform==="youtube"?"service_disabled":null,timing:postingTimeEvidence([],platform,"Asia/Kolkata"),nativeUrl:platform==="youtube"?"https://studio.youtube.com/":platform==="instagram"?"https://www.instagram.com/accounts/insights/":platform==="facebook"?"https://business.facebook.com/latest/insights":"https://www.threads.com/insights",latestProject:null}))
  };
  return <><p className="action-notice" role="status">LOCAL FICTIONAL FIXTURE — no real analytics. Refresh is disabled. Production returns 404.</p><ChannelAnalytics data={data} preview/></>;
}
