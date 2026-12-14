import type { Stage } from "./workflow";

/** An already-selected idea goes to planning, not back to discovery. */
export function projectRoute(project: {id:string;stage:Stage}) {
  const route = {foundation:"/foundation",idea:"/plan",plan:"/plan",edit:"/edit",publish:"/publish",engage:"/engage",learn:"/learn"}[project.stage];
  return `${route}?project=${encodeURIComponent(project.id)}`;
}
