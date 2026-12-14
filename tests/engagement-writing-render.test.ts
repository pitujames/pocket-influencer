import {it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {EngagementWritingReview} from "@/components/EngagementWritingReview";
const writing={version:1 as const,hookPromise:"A real question viewers want answered.",payoff:"A filmed answer without a fabricated result.",commentReason:"A simple preference viewers can answer immediately.",pinnedCommentDraft:"An additional useful note about the actual rules."};
it("shows a private distinct pinned draft and truthful manual action without claiming delivery",()=>{
 const html=renderToStaticMarkup(createElement(EngagementWritingReview,{writing}));
 expect(html).toContain("Opening promise");expect(html).toContain("Earned payoff");
 expect(html).toContain("Copy pinned draft");expect(html).toContain("Not posted or pinned automatically");
 expect(html).toContain(writing.pinnedCommentDraft);
});
it("shows optional challenge as an unapproved proposal with practical follow-through",()=>{
 const html=renderToStaticMarkup(createElement(EngagementWritingReview,{writing:{...writing,challengeProposal:{status:"requires_creator_approval",invitation:"An optional filmed attempt",rules:"One equal turn; participants may decline",followThrough:"Show only the actual real outcome",boundaries:"No fees, prizes or pressure; consent first"}}}));
 expect(html).toContain("needs your approval");expect(html).toContain("not an approved offer or commitment");
 expect(html).toContain("Genuine follow-through");expect(html).toContain("Limits &amp; consent");
});
