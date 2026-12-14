import type {MasterPlan} from "@/domain/contracts";

export function AudienceStrategy({plan,checklist=false}:{plan:MasterPlan;checklist?:boolean}){
  const strategy=plan.audienceStrategy;
  return <section className="surface audience-strategy" aria-label={checklist?"Final cut checklist":"Watch, save and share strategy"}>
    <span className="eyebrow">{checklist?"Before you upload":"Built for your audience"}</span>
    <h2>{checklist?"Check your cut against the approved story":"A reason to watch. A reason to return."}</h2>
    <p className="muted">{checklist?"Review these yourself. CreatorCrew has not watched or verified your video.":"Creative choices for this episode, not a prediction of reach."}</p>
    {strategy?<div className="audience-grid">
      <article><h3>Keep watching</h3><p>{strategy.watch.hookReason}</p><p>{strategy.watch.progression}</p><strong>Payoff</strong><p>{strategy.watch.payoff}</p></article>
      <article><h3>{strategy.save.applicable?"Worth saving":"No forced save prompt"}</h3><p>{strategy.save.reason}</p>{strategy.save.usefulMoment&&<p>{strategy.save.usefulMoment}</p>}</article>
      <article><h3>Worth sharing</h3><strong>{strategy.share.recipient}</strong><p>{strategy.share.reason}</p><p>{strategy.share.moment}</p></article>
    </div>:<p className="muted">This older plan has no explicit watch/save/share strategy. Its saved story is preserved; a newly generated plan will include these choices.</p>}
    {checklist&&<ul><li>Does the opening deliver the approved hook: “{plan.selectedHook}”?</li><li>Can viewers follow the action and see the payoff?</li><li>Are captions readable, audio clear and facts accurate?</li><li>Editing direction: {plan.edit.pacing} · {plan.edit.subtitles}</li></ul>}
    {strategy&&!checklist&&<p className="muted"><strong>One next experiment:</strong> {strategy.experiment.change} <strong>Measure:</strong> {strategy.experiment.measure}</p>}
  </section>;
}
