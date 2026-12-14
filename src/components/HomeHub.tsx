import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clapperboard,
  Film,
  FileText,
  Lightbulb,
  MessageSquare,
  PanelsTopLeft,
  RadioTower,
  Scissors,
  Share2,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { WORKSPACE_SECTIONS } from "@/domain/workspace-sections";
import { PLATFORMS } from "@/domain/platforms";
import { STAGE_LABEL, type Stage } from "@/domain/workflow";
import { projectRoute } from "@/domain/project-route";
import type { HomeActiveProject, HomeConnectionAlert } from "@/data/home";

const icons = {
  connections: RadioTower,
  ideas: Lightbulb,
  planning: Clapperboard,
  publishing: PanelsTopLeft,
  growth: TrendingUp,
};

const selectionBadgeLabel: Record<string, string> = {
  selected: "SELECTED VIDEO",
  in_progress: "ACTIVE IN-PROGRESS VIDEO",
  recent: "RECENTLY UPDATED VIDEO",
};

export function HomeHub({
  name,
  hasChannel,
  connections,
  activeProject,
  connectionAlerts,
}: {
  name: string;
  hasChannel: boolean;
  connections: number;
  activeProject?: HomeActiveProject | null;
  connectionAlerts?: HomeConnectionAlert[];
}) {
  const firstName = name.trim().split(/\s+/)[0] || "there";

  return (
    <main className="content home-hub">
      <header className="home-heading">
        <span className="home-welcome">YOUR CREATOR WORKSPACE</span>
        <h1>Good to see you, {firstName}.</h1>
        <Link href="/projects" className="home-project-link">
          My projects <ArrowRight size={14} />
        </Link>
      </header>

      {/* Connection Alerts Banner */}
      {connectionAlerts && connectionAlerts.length > 0 && (
        <div className="home-connection-alerts" role="alert">
          {connectionAlerts.map((alert) => (
            <div key={alert.platform} className="home-connection-alert-item">
              <AlertTriangle size={18} className="alert-icon" />
              <div>
                <strong>{alert.label} Attention Needed:</strong> {alert.message}
              </div>
              <Link href={alert.href} className="btn-alert-action">
                Fix Connection <ArrowRight size={13} />
              </Link>
            </div>
          ))}
        </div>
      )}

      {!hasChannel && (
        <Link className="home-first-step" href="/foundation">
          <Check size={17} />
          <span>
            Start with your Channel DNA{" "}
            <small>Set your niche, audience and language once.</small>
          </span>
          <ArrowRight size={16} />
        </Link>
      )}

      {/* Creator Workflow & Crew Assistance Card */}
      <section className="home-autopilot-card" aria-labelledby="creator-autopilot-heading">
        <div className="home-autopilot-header">
          <div>
            <span className="home-autopilot-kicker">
              <Zap size={14} /> CREATOR WORKFLOW & CREW ASSIST
            </span>
            <h2 id="creator-autopilot-heading">
              Tu vision de, video bana aur approve kar — crew baki steps mein saath dega.
            </h2>
          </div>
          {activeProject ? (
            <Link className="btn primary home-autopilot-cta" href={projectRoute(activeProject)}>
              Continue: {STAGE_LABEL[activeProject.stage]} <ArrowRight size={15} />
            </Link>
          ) : (
            <Link className="btn primary home-autopilot-cta" href="/ideas?new=1">
              Start new video <ArrowRight size={15} />
            </Link>
          )}
        </div>

        {/* Active Project Banner */}
        {activeProject && (
          <div className="home-active-banner">
            <div className="home-active-info">
              <span className="home-active-tag">
                {selectionBadgeLabel[activeProject.selectionType] || "CURRENT PROJECT"}
              </span>
              <h3>{activeProject.title}</h3>
              <p className="home-active-action">{activeProject.nextAction}</p>
              <div className="home-project-indicators" aria-label="Project readiness indicators">
                <span className={`indicator-pill ${activeProject.hasPlan ? (activeProject.planApproved ? "good" : "pending") : "needed"}`}>
                  {activeProject.hasPlan ? (activeProject.planApproved ? "Plan: Approved" : "Plan: Draft") : "Plan: Not started"}
                </span>
                <span className={`indicator-pill ${activeProject.hasVideo ? "good" : "needed"}`}>
                  {activeProject.hasVideo ? "Video: Ready" : "Video: Needed"}
                </span>
                <span className={`indicator-pill ${activeProject.publishedCount > 0 ? "good" : activeProject.scheduledCount > 0 ? "scheduled" : "pending"}`}>
                  {activeProject.publishedCount > 0 ? "Published" : activeProject.scheduledCount > 0 ? "Scheduled" : "Release: Pending"}
                </span>
              </div>
            </div>
            <div className="home-active-quick-links">
              {activeProject.hasPlan ? (
                <Link
                  href={`/plan/call-sheet?project=${encodeURIComponent(activeProject.id)}`}
                  className="home-quick-pill"
                  title="Open WhatsApp-ready shoot sheet"
                >
                  <Film size={14} /> Shoot Sheet
                </Link>
              ) : (
                <Link
                  href={`/plan?project=${encodeURIComponent(activeProject.id)}`}
                  className="home-quick-pill"
                  title="Create or review shooting plan"
                >
                  <FileText size={14} /> Build Plan
                </Link>
              )}
              {activeProject.hasVideo ? (
                <Link
                  href={`/publish?project=${encodeURIComponent(activeProject.id)}`}
                  className="home-quick-pill"
                  title="Review packaging and schedule release"
                >
                  <Share2 size={14} /> Multi-Post
                </Link>
              ) : (
                <Link
                  href={`/edit?project=${encodeURIComponent(activeProject.id)}`}
                  className="home-quick-pill"
                  title="Upload or review video cut"
                >
                  <Scissors size={14} /> Edit Cut
                </Link>
              )}
              {activeProject.publishedCount > 0 ? (
                <Link
                  href={`/engage?project=${encodeURIComponent(activeProject.id)}`}
                  className="home-quick-pill"
                  title="View & manage comment replies"
                >
                  <MessageSquare size={14} /> Comments
                </Link>
              ) : (
                <Link
                  href="/comments"
                  className="home-quick-pill"
                  title="Setup comment rules or link published post"
                >
                  <MessageSquare size={14} /> Reply Rules
                </Link>
              )}
            </div>
          </div>
        )}

        {/* 2-Column Split: Creator Actions (Green) vs Crew Assistance (Red) */}
        <div className="home-flow-grid">
          <div className="home-flow-col home-flow-creator">
            <div className="home-flow-col-head">
              <span className="home-flow-badge creator-badge">YOU CREATE</span>
              <h4>3 Creative Steps</h4>
            </div>
            <ol className="home-flow-steps">
              <li>
                <Link
                  href={
                    activeProject
                      ? `/hooks?project=${encodeURIComponent(activeProject.id)}`
                      : "/ideas?new=1"
                  }
                >
                  <span className="step-num">1</span>
                  <div>
                    <strong>💡 Pick Idea &amp; Hook</strong>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              </li>
              <li>
                <Link
                  href={
                    activeProject
                      ? activeProject.hasPlan
                        ? `/plan/call-sheet?project=${encodeURIComponent(activeProject.id)}`
                        : `/plan?project=${encodeURIComponent(activeProject.id)}`
                      : "/plan"
                  }
                >
                  <span className="step-num">2</span>
                  <div>
                    <strong>🎬 Shoot &amp; Record</strong>
                    <small className="step-desc">
                      {activeProject
                        ? activeProject.hasPlan
                          ? "Call sheet ready"
                          : "Build shooting plan first"
                        : "Call sheet ready"}
                    </small>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              </li>
              <li>
                <Link
                  href={
                    activeProject
                      ? `/edit?project=${encodeURIComponent(activeProject.id)}`
                      : "/edit?mode=direct"
                  }
                >
                  <span className="step-num">3</span>
                  <div>
                    <strong>✂️ Edit &amp; Upload Cut</strong>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              </li>
            </ol>
          </div>

          <div className="home-flow-col home-flow-agents">
            <div className="home-flow-col-head">
              <span className="home-flow-badge agent-badge">
                <Sparkles size={11} /> CREW ASSIST
              </span>
              <h4>Prepared for Your Approval</h4>
            </div>
            <ol className="home-flow-steps">
              <li>
                <Link
                  href={
                    activeProject
                      ? `/publish?project=${encodeURIComponent(activeProject.id)}`
                      : "/publish"
                  }
                >
                  <span className="step-num agent-num">4</span>
                  <div>
                    <strong>📦 Cross-Platform Packager</strong>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              </li>
              <li>
                <Link href="/workspace/publishing">
                  <span className="step-num agent-num">5</span>
                  <div>
                    <strong>📅 Multi-Platform Scheduler</strong>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              </li>
              <li>
                <Link
                  href={
                    activeProject && activeProject.publishedCount > 0
                      ? `/engage?project=${encodeURIComponent(activeProject.id)}`
                      : "/comments"
                  }
                >
                  <span className="step-num agent-num">6</span>
                  <div>
                    <strong>💬 Auto-Replies &amp; Engagement</strong>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              </li>
              <li>
                <Link
                  href={
                    activeProject && activeProject.publishedCount > 0
                      ? `/learn?project=${encodeURIComponent(activeProject.id)}`
                      : "/analytics"
                  }
                >
                  <span className="step-num agent-num">7</span>
                  <div>
                    <strong>📈 Growth Insights Loop</strong>
                    <small className="step-desc">
                      {activeProject && activeProject.publishedCount > 0
                        ? "Episode lessons feed next idea"
                        : "Channel performance & growth"}
                    </small>
                  </div>
                  <ArrowUpRight size={14} />
                </Link>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* 5 Workspaces - Clean & Minimal */}
      <div className="home-workspaces-heading">
        <span className="home-welcome">WORKSPACES</span>
        <h2>Explore Modules</h2>
      </div>

      <nav className="home-five-sections" aria-label="Your five workspaces">
        {WORKSPACE_SECTIONS.map((section) => {
          const Icon = icons[section.id];
          return (
            <Link
              key={section.id}
              href={`/workspace/${section.id}`}
              className={`home-section home-section-${section.tone}`}
            >
              <div className="home-section-top">
                <span className="home-section-icon">
                  <Icon size={23} strokeWidth={1.6} aria-hidden="true" />
                </span>
                <span className="home-section-number">{section.number}</span>
              </div>
              <div className="home-section-copy">
                <h2>{section.title}</h2>
              </div>
              <footer>
                <span>
                  {section.id === "connections"
                    ? `${connections} of ${PLATFORMS.length} social accounts connected`
                    : section.detail}
                </span>
                <ArrowRight size={18} aria-hidden="true" />
              </footer>
            </Link>
          );
        })}
      </nav>
    </main>
  );
}
