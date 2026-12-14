export type EpisodeFailureKind="format"|"empty"|"timeout"|"quality";
export class EpisodeGenerationError extends Error{
 constructor(readonly kind:EpisodeFailureKind,message:string,readonly stage?:"story"|"packaging"|"review"){
  super(message);this.name="EpisodeGenerationError";
 }
}
export function episodeFailureMessage(error:unknown):string|null{
 if(!(error instanceof EpisodeGenerationError))return null;
 const safe=" Your previous ideas are unchanged.";
 if(error.kind==="format")return "The AI response could not be read in the required format after one repair. No new episode was accepted."+safe;
 if(error.kind==="empty")return "The AI returned no complete episode response. No creative-review result is being claimed."+safe;
 if(error.kind==="timeout")return "The episode request ran out of time before review finished. No unreviewed ideas were accepted."+safe;
 return "No fresh episode passed the creator review this time. Try a more specific person, place or situation in I have an idea."+safe;
}
