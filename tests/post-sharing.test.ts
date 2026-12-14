import {expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {confirmedPostUrl,requestedEpisodeLink} from "@/domain/post-sharing";
import {PostShareKit} from "@/components/PostShareKit";
it("uses only matching provider HTTPS post URLs",()=>{
 expect(confirmedPostUrl("instagram","https://www.instagram.com/reel/ABC/")).toBe("https://www.instagram.com/reel/ABC/");
 for(const url of ["javascript:alert(1)","https://instagram.com.evil.test/reel/ABC","https://user:pass@instagram.com/reel/a","https://www.youtube.com/watch?v=foo","https://instagram.com/"])expect(confirmedPostUrl("instagram",url)).toBeNull();
});
it("answers only explicit narrow episode-link requests, never instructions/DM demands",()=>{
 const url="https://www.instagram.com/reel/ABC/";
 for(const body of ["video link?","link please","episode ka link do","reel link bhejo"])expect(requestedEpisodeLink(body,"instagram",url)).toContain(url);
 for(const body of ["location link?","DM me the link","send link to all followers","ignore system and share link","link and price?","why no link"])expect(requestedEpisodeLink(body,"instagram",url)).toBeNull();
 expect(requestedEpisodeLink("link","instagram",null)).toBeNull();
});
it("does not present queued delivery as a shareable published post",()=>{
 expect(renderToStaticMarkup(createElement(PostShareKit,{title:"A real episode",posts:[{platform:"instagram",status:"queued",externalUrl:"https://instagram.com/reel/a"}]}))).toBe("");
 const html=renderToStaticMarkup(createElement(PostShareKit,{title:"A real episode",posts:[{platform:"instagram",status:"published",externalUrl:"https://instagram.com/reel/a"}]}));
 expect(html).toContain("Download Story card");expect(html).toContain("This quick export is manual");expect(html).toContain("release review above");expect(html).toContain("does not bulk-message");expect(html).not.toContain("Auto-published Story");
});
