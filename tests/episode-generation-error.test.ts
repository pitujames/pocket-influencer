import {expect,it} from "vitest";
import {EpisodeGenerationError,episodeFailureMessage} from "@/domain/episode-generation-error";
it("does not present a response-format failure as a creative rejection or expose raw provider text",()=>{
 const error=new EpisodeGenerationError("format","secret draft here","story");
 expect(episodeFailureMessage(error)).toContain("required format");expect(episodeFailureMessage(error)).not.toContain("secret");
 expect(episodeFailureMessage(new EpisodeGenerationError("quality","private"))).toContain("creator review");
 expect(episodeFailureMessage(new Error("provider 429"))).toBeNull();
});
