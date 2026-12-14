import {expect,it} from "vitest";
import {storyTextLines} from "@/domain/story-text";
const measure=(text:string)=>Array.from(text).length;
it("keeps normal words intact instead of breaking the Story headline mid-word",()=>{
 expect(storyTextLines("One market. One delicious challenge.",measure,16,5)).toEqual(["One market. One","delicious","challenge."]);
});
it("keeps explicit paragraph breaks and ignores repeated whitespace",()=>{
 expect(storyTextLines("One  market\nOne challenge",measure,20,5)).toEqual(["One market","One challenge"]);
});
it("bounds unbroken text without overflowing the artwork",()=>{
 expect(storyTextLines("abcdefghijk",measure,4,5)).toEqual(["abcd","efgh","ijk"]);
});
it("shows an ellipsis when the visible text must be shortened",()=>{
 const result=storyTextLines("One market. One delicious challenge.",measure,12,2);
 expect(result).toHaveLength(2);expect(result[1].endsWith("…")).toBe(true);expect(result.every(line=>measure(line)<=12)).toBe(true);
});
