import type {WorkspaceHubData} from "@/data/workspace-hub";
export const hubFixture:WorkspaceHubData={
 available:true,channel:{id:"00000000-0000-4000-8000-000000000010",name:"Fictional food show",niche:"Local food, real reactions and friendly bill challenges"},
 channels:[{id:"00000000-0000-4000-8000-000000000010",name:"Fictional food show"}],
 projects:[{id:"00000000-0000-4000-8000-000000000002",title:"Two friends. One bill. Who picks the better order?",stage:"plan",updatedAt:"2026-11-09T08:00:00Z"}],
 projectId:undefined,connections:["instagram","facebook","threads","google_drive"].map(platform=>({platform,status:"connected",verifiedAt:"2026-11-09T08:00:00Z",scopes:[]})),
 google:{connected:true,analytics:true,checkedAt:"2026-11-09T08:00:00Z"},api:null,
 workers:{comments:{configured:true,paused:false,commentsOnly:true,ready:true,lastCompletedAt:"2026-11-09T08:15:00Z",message:"Fictional example only"},posting:{configured:true,ready:false,lastCompletedAt:null,message:"No recent completed run in this fictional fixture."}},
 analytics:null,calendar:[{id:"00000000-0000-4000-8000-000000000030",projectId:"00000000-0000-4000-8000-000000000002",title:"Two friends. One bill. Who picks the better order?",platform:"youtube",status:"scheduled_pending",scheduledFor:"2026-11-10T14:30:00Z"}],checkedAt:"2026-11-09T08:15:00Z",
};
