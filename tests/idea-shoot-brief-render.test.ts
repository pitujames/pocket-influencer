import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,it} from "vitest";
import {IdeaShootBrief} from "@/components/IdeaShootBrief";
import {vetoStoryEngine} from "./fixtures/idea-story";
it("shows useful output and accessible collapsed pre-shoot checks without pretending results",()=>{
  const html=renderToStaticMarkup(createElement(IdeaShootBrief,{brief:{humanTension:"Dost ki safe pick ko host ka ek veto badal sakta hai.",viewerTakeaway:"Actual order aur receipt capture karni hai; result abhi verify nahi hua.",shootChecks:["Dost ki consent pehle confirm karo.","Available menu aur cap agree karo.","Finite scoring rule camera par bolo."]}}));
  expect(html).toContain("WHY THESE PEOPLE");expect(html).toContain("VIEWER GETS");
  expect(html).toContain("Before you shoot");expect(html).toContain("3 checks");
  expect(html).toContain("<details>");expect(html).not.toContain("<details open");
  expect(html).toContain("result abhi verify nahi hua");
});
it("exposes the actual story progression and qualified share/save hypotheses without inflating the card",()=>{
 const html=renderToStaticMarkup(createElement(IdeaShootBrief,{brief:{humanTension:"Dost ki safe pick ko host ka ek veto badal sakta hai.",viewerTakeaway:"Actual order aur receipt record karo, bina result invent kiye.",shootChecks:["Consent pehle confirm karo.","Actual bill cap agree karo.","Filming access check karo."],storyEngine:{...vetoStoryEngine,saveFor:"Yeh save-first idea nahi; primary value doston ka real matchup hai."}}}));
 expect(html).toContain("Why viewers stay &amp; share");expect(html).toContain(vetoStoryEngine.firstFrame);expect(html).toContain("save-first idea nahi");expect(html).not.toContain("<details open");
});
