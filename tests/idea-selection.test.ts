import { describe,expect,it } from "vitest";
import { parseLocalDeadline,personalIdeaSchema,radarSelectionSchema,validEvidenceUrl } from "@/domain/idea-selection";

describe("idea selection safety",()=>{
  it("accepts supported platform evidence and rejects unsafe or unrelated links",()=>{
    expect(validEvidenceUrl("https://www.youtube.com/watch?v=abc")).toBe(true);
    expect(validEvidenceUrl("https://instagram.com/reel/abc")).toBe(true);
    expect(validEvidenceUrl("https://x.com/creator/status/123")).toBe(true);
    expect(validEvidenceUrl("http://youtube.com/watch?v=abc")).toBe(false);
    expect(validEvidenceUrl("https://example.com/watch?v=abc")).toBe(false);
    expect(validEvidenceUrl("https://example.com/news/story","gdelt")).toBe(true);
    expect(validEvidenceUrl("https://tiktok.com/video/abc")).toBe(false);
  });

  it("lets both personal and Radar ideas defer timing to Plan",()=>{
    const future=new Date(Date.now()+86_400_000).toISOString();
    expect(personalIdeaSchema.safeParse({idea:"A real creator idea with enough detail",title:"",deadline:future,requestId:crypto.randomUUID()}).success).toBe(true);
    expect(personalIdeaSchema.safeParse({idea:"A real creator idea with enough detail",requestId:crypto.randomUUID()}).success).toBe(true);
    expect(personalIdeaSchema.safeParse({idea:"A real creator idea with enough detail",deadline:"2000-01-01T00:00:00Z",requestId:crypto.randomUUID()}).success).toBe(false);
    expect(radarSelectionSchema.safeParse({runId:crypto.randomUUID(),candidateId:"candidate-1"}).success).toBe(true);
    expect(parseLocalDeadline("not-a-date")).toBeNull();
  });
});
