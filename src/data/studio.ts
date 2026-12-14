import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, databaseConfigured } from "@/db/client";
import {
  artifacts,
  channels,
  comments,
  jobs,
  platformConnections,
  projects,
  publications,
} from "@/db/schema";
import { currentUser } from "@/lib/current-user";
import { STAGES, type Stage } from "@/domain/workflow";

export type StudioAgentStatus = "idle" | "working" | "needs_attention" | "done";

export type StudioData = {
  user: { name: string; email: string } | null;
  channel: { id: string; name: string } | null;
  connections: number;
  activeProject: {
    id: string;
    title: string;
    stage: Stage;
    nextAction: string;
    updatedAt: string;
    stageIndex: number;
    stagePercent: number;
    continueHref: string;
    agents: {
      ideas: StudioAgentStatus;
      planning: StudioAgentStatus;
      posting: StudioAgentStatus;
      engagement: StudioAgentStatus;
      analytics: StudioAgentStatus;
    };
    posting: {
      scheduled: number;
      published: number;
      drafts: number;
      platforms: Array<{ platform: string; status: string }>;
    };
    engagement: {
      pendingReplies: number;
      activeRules: number;
    };
    hasVideo: boolean;
    hasPlan: boolean;
  } | null;
  recentProjects: Array<{
    id: string;
    title: string;
    stage: Stage;
    nextAction: string;
    updatedAt: string;
  }>;
};

function stageToHref(stage: Stage, projectId: string): string {
  const routes: Record<Stage, string> = {
    foundation: "/foundation",
    idea: "/plan",
    plan: "/plan",
    edit: "/edit",
    publish: "/publish",
    engage: "/engage",
    learn: "/learn",
  };
  return `${routes[stage]}?project=${encodeURIComponent(projectId)}`;
}

function agentStatusForStage(
  projectStage: Stage,
  agentStage: "ideas" | "planning" | "posting" | "engagement" | "analytics",
  extraData: {
    hasPlan: boolean;
    hasVideo: boolean;
    scheduledCount: number;
    publishedCount: number;
    pendingReplies: number;
  }
): StudioAgentStatus {
  const stageIdx = STAGES.indexOf(projectStage);

  switch (agentStage) {
    case "ideas":
      if (stageIdx >= STAGES.indexOf("plan")) return "done";
      if (stageIdx >= STAGES.indexOf("idea")) return "working";
      return "idle";

    case "planning":
      if (stageIdx >= STAGES.indexOf("edit")) return "done";
      if (stageIdx >= STAGES.indexOf("plan")) {
        return extraData.hasPlan ? "working" : "needs_attention";
      }
      return "idle";

    case "posting":
      if (stageIdx >= STAGES.indexOf("engage")) {
        return extraData.publishedCount > 0 ? "done" : "working";
      }
      if (stageIdx >= STAGES.indexOf("publish")) {
        if (extraData.scheduledCount > 0) return "working";
        return extraData.hasPlan && extraData.hasVideo ? "needs_attention" : "idle";
      }
      return "idle";

    case "engagement":
      if (stageIdx >= STAGES.indexOf("engage")) {
        return extraData.pendingReplies > 0 ? "needs_attention" : "working";
      }
      return "idle";

    case "analytics":
      if (stageIdx >= STAGES.indexOf("learn")) return "working";
      if (stageIdx >= STAGES.indexOf("engage")) return "idle";
      return "idle";

    default:
      return "idle";
  }
}

export async function loadStudio(): Promise<StudioData> {
  if (!databaseConfigured) return { user: null, channel: null, connections: 0, activeProject: null, recentProjects: [] };

  const user = await currentUser();
  if (!user) return { user: null, channel: null, connections: 0, activeProject: null, recentProjects: [] };

  const [channel] = await db
    .select({ id: channels.id, name: channels.name })
    .from(channels)
    .where(eq(channels.userId, user.id))
    .orderBy(desc(channels.updatedAt))
    .limit(1);

  if (!channel) return { user: { name: user.name, email: user.email }, channel: null, connections: 0, activeProject: null, recentProjects: [] };

  // Load connections count
  const connectionRows = await db
    .select({ platform: platformConnections.platform, status: platformConnections.status })
    .from(platformConnections)
    .where(and(eq(platformConnections.channelId, channel.id), eq(platformConnections.status, "connected")));

  // Load recent projects
  const projectRows = await db
    .select({
      id: projects.id,
      title: projects.title,
      stage: projects.stage,
      nextAction: projects.nextAction,
      updatedAt: projects.updatedAt,
    })
    .from(projects)
    .where(eq(projects.channelId, channel.id))
    .orderBy(desc(projects.updatedAt))
    .limit(6);

  if (projectRows.length === 0) {
    return {
      user: { name: user.name, email: user.email },
      channel,
      connections: connectionRows.length,
      activeProject: null,
      recentProjects: [],
    };
  }

  const active = projectRows[0];
  const stageIndex = STAGES.indexOf(active.stage);
  const stagePercent = Math.round((stageIndex / (STAGES.length - 1)) * 100);

  // Load active project details in parallel
  const [pubRows, jobRows, commentRows, artifactRows] = await Promise.all([
    db
      .select({ platform: publications.platform, status: publications.status, scheduledFor: publications.scheduledFor })
      .from(publications)
      .where(eq(publications.projectId, active.id)),
    db
      .select({ status: jobs.status, type: jobs.type })
      .from(jobs)
      .where(eq(jobs.projectId, active.id))
      .orderBy(desc(jobs.createdAt))
      .limit(20),
    // Count unreplied comments across all publications for this project
    db
      .select({ id: comments.id })
      .from(comments)
      .innerJoin(publications, eq(comments.publicationId, publications.id))
      .where(and(eq(publications.projectId, active.id), eq(comments.replied, false)))
      .limit(99),
    db
      .select({ kind: artifacts.kind })
      .from(artifacts)
      .where(eq(artifacts.projectId, active.id))
      .orderBy(desc(artifacts.revision))
      .limit(30),
  ]);

  const hasPlan = artifactRows.some(a => a.kind === "master_plan" || a.kind === "plan_v2");
  const hasVideo = artifactRows.some(a => a.kind === "final_video");
  const scheduledCount = pubRows.filter(p => p.status === "scheduled").length;
  const publishedCount = pubRows.filter(p => p.status === "published").length;
  const draftCount = pubRows.filter(p => p.status === "draft").length;
  const pendingReplies = commentRows.length;
  const activeRules = jobRows.filter(j => j.type === "reply" && j.status === "queued").length;

  const agents = {
    ideas: agentStatusForStage(active.stage, "ideas", { hasPlan, hasVideo, scheduledCount, publishedCount, pendingReplies }),
    planning: agentStatusForStage(active.stage, "planning", { hasPlan, hasVideo, scheduledCount, publishedCount, pendingReplies }),
    posting: agentStatusForStage(active.stage, "posting", { hasPlan, hasVideo, scheduledCount, publishedCount, pendingReplies }),
    engagement: agentStatusForStage(active.stage, "engagement", { hasPlan, hasVideo, scheduledCount, publishedCount, pendingReplies }),
    analytics: agentStatusForStage(active.stage, "analytics", { hasPlan, hasVideo, scheduledCount, publishedCount, pendingReplies }),
  };

  return {
    user: { name: user.name, email: user.email },
    channel,
    connections: connectionRows.length,
    activeProject: {
      id: active.id,
      title: active.title,
      stage: active.stage,
      nextAction: active.nextAction,
      updatedAt: active.updatedAt.toISOString(),
      stageIndex,
      stagePercent,
      continueHref: stageToHref(active.stage, active.id),
      agents,
      posting: {
        scheduled: scheduledCount,
        published: publishedCount,
        drafts: draftCount,
        platforms: pubRows.map(p => ({ platform: p.platform, status: p.status })),
      },
      engagement: {
        pendingReplies,
        activeRules,
      },
      hasVideo,
      hasPlan,
    },
    recentProjects: projectRows.map(p => ({
      id: p.id,
      title: p.title,
      stage: p.stage,
      nextAction: p.nextAction,
      updatedAt: p.updatedAt.toISOString(),
    })),
  };
}
