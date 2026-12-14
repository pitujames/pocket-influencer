"use client";
import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  FolderKanban,
  MoreHorizontal,
  Search,
  UploadCloud,
  Lightbulb,
  Target,
  FileText,
  Trash2,
} from "lucide-react";
import type { ShellWorkspace } from "./AppShell";
import { STAGES, STAGE_LABEL, type Stage } from "@/domain/workflow";
import { projectRoute } from "@/domain/project-route";
import { displayDate } from "@/domain/display-time";
import { deleteProjectAction } from "@/app/actions/delete-project";

export function ProjectLibrary({ projects }: { projects: ShellWorkspace["projects"] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<Stage | "all">("all");
  const [projectList, setProjectList] = useState(projects);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setProjectList(projects);
  }, [projects]);

  const activeMission = useMemo(
    () => projectList.find((p) => p.stage === "plan" || p.stage === "edit" || p.stage === "publish") ?? projectList[0] ?? null,
    [projectList]
  );
  const matches = useMemo(
    () =>
      projectList.filter(
        (item) =>
          (stage === "all" || item.stage === stage) &&
          `${item.title} ${item.nextAction}`.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [projectList, stage, query]
  );

  async function handleDelete(projectId: string, title: string) {
    const confirmed = window.confirm(
      `Kya aap pakka is project ko delete karna chahte hain?\n\n"${title}"\n\nIska script, plan aur related data permanently remove ho jayega.`
    );
    if (!confirmed) return;

    setDeletingId(projectId);
    setNotice(null);
    try {
      const res = await deleteProjectAction(projectId);
      if (!res.ok) {
        alert(res.error || "Project delete nahi ho paya.");
        return;
      }
      setProjectList((prev) => prev.filter((p) => p.id !== projectId));
      setNotice(`"${title}" successfully delete ho gaya.`);
      router.refresh();
    } catch {
      alert("Delete request interrupted. Refresh karke check karein.");
    } finally {
      setDeletingId(null);
    }
  }

  if (!projectList.length)
    return (
      <section className="projects-empty">
        <FolderKanban size={26} />
        <h2>Start your first video.</h2>
        <p>Bring an idea or upload a finished edit.</p>
        <Link className="btn primary" href="/ideas?new=1">
          Start with an idea <ArrowRight size={14} />
        </Link>
        <Link className="btn" href="/edit?mode=direct">
          Upload a video
        </Link>
      </section>
    );

  return (
    <>
      {notice && (
        <div className="project-delete-notice" role="status">
          <span>✓ {notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      )}
      {activeMission && !query && stage === "all" && (
        <article className="active-mission-card">
          <div className="active-mission-badge">
            <Target size={14} />
            <span>
              CURRENT ACTIVE MISSION · {STAGE_LABEL[activeMission.stage]}
            </span>
          </div>
          <h2>{activeMission.title}</h2>
          <p>{activeMission.nextAction}</p>
          <div className="active-mission-actions">
            <Link className="btn primary" href={projectRoute(activeMission)}>
              Continue Mission <ArrowRight size={14} />
            </Link>
            {activeMission.stage === "plan" && (
              <Link
                className="btn"
                href={`/plan/call-sheet?project=${activeMission.id}`}
              >
                <FileText size={14} /> Phone Shoot Sheet
              </Link>
            )}
            <Link className="btn" href={`/handoff?project=${activeMission.id}`}>
              Handoff Brief
            </Link>
          </div>
        </article>
      )}
      <div className="project-library-toolbar">
        <label>
          <Search size={16} />
          <input
            aria-label="Find a project"
            placeholder="Find a project…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          aria-label="Filter projects by stage"
          value={stage}
          onChange={(event) => setStage(event.target.value as Stage | "all")}
        >
          <option value="all">All stages</option>
          {STAGES.map((item) => (
            <option key={item} value={item}>
              {STAGE_LABEL[item]}
            </option>
          ))}
        </select>
        <span role="status">
          {matches.length} project{matches.length === 1 ? "" : "s"}
        </span>
      </div>
      {matches.length ? (
        <section className="project-library-list" aria-label="Your projects">
          {matches.map((item) => {
            const Icon = item.direct ? UploadCloud : Lightbulb;
            return (
              <article key={item.id}>
                <span
                  className="project-item-icon"
                  title={item.direct ? "Finished video" : "From an idea"}
                >
                  <Icon size={19} />
                </span>
                <div className="project-item-copy">
                  <Link href={projectRoute(item)}>{item.title}</Link>
                  <p>{item.nextAction}</p>
                </div>
                <div className="project-item-stage">
                  <span>{STAGE_LABEL[item.stage]}</span>
                  <time dateTime={item.updatedAt}>
                    {displayDate(item.updatedAt)}
                  </time>
                </div>
                <Link
                  className="project-item-open"
                  href={projectRoute(item)}
                  aria-label={`Open ${item.title}`}
                >
                  <span>Open</span>
                  <ArrowRight size={16} />
                </Link>
                <details
                  className="project-item-menu"
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.currentTarget.open = false;
                      event.currentTarget.querySelector("summary")?.focus();
                    }
                  }}
                >
                  <summary aria-label={`Options for ${item.title}`}>
                    <MoreHorizontal size={18} />
                  </summary>
                  <div>
                    <Link href={`/handoff?project=${item.id}`}>
                      Drive & editor brief
                    </Link>
                    <button
                      type="button"
                      className="btn-delete-project"
                      disabled={deletingId === item.id}
                      onClick={() => void handleDelete(item.id, item.title)}
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 size={13} />
                      <span>{deletingId === item.id ? "Deleting…" : "Delete Project"}</span>
                    </button>
                  </div>
                </details>
              </article>
            );
          })}
        </section>
      ) : (
        <div className="projects-filter-empty">
          <h2>No matching projects</h2>
          <p>Try another title or stage.</p>
          <button
            className="btn"
            onClick={() => {
              setQuery("");
              setStage("all");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
