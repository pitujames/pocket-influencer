import type {ShootBrief} from "@/domain/idea-quality";

export function IdeaShootBrief({brief}:{brief:ShootBrief}){
  return <section className="idea-shoot-brief" aria-label="Why this is worth filming">
    <div><small>WHY THESE PEOPLE</small><p>{brief.humanTension}</p></div>
    <div><small>VIEWER GETS</small><p>{brief.viewerTakeaway}</p></div>
    {brief.storyEngine&&<details><summary>Why viewers stay & share</summary><dl className="idea-story-engine">
      {([["FIRST FRAME",brief.storyEngine.firstFrame],["QUESTION TO ANSWER",brief.storyEngine.viewerQuestion],["REAL CHOICE",brief.storyEngine.decision],["PAYOFF TO CAPTURE",brief.storyEngine.reveal],["WHO MIGHT SEND IT",brief.storyEngine.sendTo],["SAVE VALUE",brief.storyEngine.saveFor]] as const).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl></details>}
    <details><summary>Before you shoot <span>{brief.shootChecks.length} checks</span></summary>
      <ul>{brief.shootChecks.map((check,index)=><li key={index}>{check}</li>)}</ul>
    </details>
  </section>;
}
