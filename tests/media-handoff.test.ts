import {describe,it,expect} from "vitest";
import {EMPTY_MEDIA_HANDOFF,editorBrief,mediaHandoffSchema,mediaHandoffSaveSchema,privateDriveFolder} from "@/domain/media-handoff";
const raw="https://drive.google.com/drive/folders/rawFolder123456789";
const exports="https://drive.google.com/drive/folders/exportFolder123456789";
describe("owner media handoff schema",()=>{
  it("keeps empty drafts backwards compatible and normalizes private folder destinations without fetching",()=>{
    expect(mediaHandoffSchema.parse(EMPTY_MEDIA_HANDOFF)).toEqual(EMPTY_MEDIA_HANDOFF);
    expect(privateDriveFolder("https://drive.google.com/drive/u/2/folders/rawFolder123456789/?usp=sharing")).toBe(raw);
    expect(privateDriveFolder(raw+"?usp=drive_link")).toBe(raw);
  });
  it.each(["http://drive.google.com/drive/folders/rawFolder123456789","https://drive.google.com.evil.test/drive/folders/rawFolder123456789","https://user:pass@drive.google.com/drive/folders/rawFolder123456789","https://drive.google.com/file/d/rawFolder123456789/view","https://drive.google.com/drive/folders/rawFolder123456789?token=secret","https://drive.google.com/drive/folders/rawFolder123456789?resourcekey=secret","https://drive.google.com/drive/folders/rawFolder123456789#secret","https://drive.google.com/drive/folders/rawFolder123456789%2fother","javascript:alert(1)","https://127.0.0.1/drive/folders/rawFolder123456789","https://drive.google.com/drive/folders/short"])("rejects unsafe or non-folder URL %s",value=>{expect(()=>privateDriveFolder(value)).toThrow();});
  it("requires separate destinations even when the same folder uses another account URL",()=>{
    const parsed=mediaHandoffSchema.safeParse({...EMPTY_MEDIA_HANDOFF,rawFolderUrl:raw,exportsFolderUrl:"https://drive.google.com/drive/u/1/folders/rawFolder123456789?usp=sharing"});expect(parsed.success).toBe(false);
  });
  it("cannot call an incomplete or unacknowledged handoff ready",()=>{
    expect(mediaHandoffSchema.safeParse({...EMPTY_MEDIA_HANDOFF,status:"brief_ready"}).success).toBe(false);
    const ready={...EMPTY_MEDIA_HANDOFF,rawFolderUrl:raw,exportsFolderUrl:exports,brief:"Keep the opening hook, actual reactions, clear captions and natural payoff.",status:"brief_ready"};
    expect(mediaHandoffSchema.safeParse(ready).success).toBe(false);expect(mediaHandoffSchema.safeParse({...ready,restrictedSharingAcknowledged:true}).success).toBe(true);
    expect(mediaHandoffSchema.safeParse({...ready,status:"creator_reviewed",restrictedSharingAcknowledged:true}).success).toBe(false);
    expect(mediaHandoffSchema.safeParse({...ready,status:"creator_reviewed",restrictedSharingAcknowledged:true,creatorReviewAcknowledged:true}).success).toBe(true);
  });
  it.each(["2026-02-31","2026-13-01","tomorrow","2026-1-1"])("rejects invalid target dates %s",deadline=>{expect(mediaHandoffSchema.safeParse({...EMPTY_MEDIA_HANDOFF,deadline}).success).toBe(false);});
  it("rejects unbounded text, control characters and extra permissions/identity fields",()=>{
    expect(mediaHandoffSchema.safeParse({...EMPTY_MEDIA_HANDOFF,brief:"x".repeat(8001)}).success).toBe(false);
    expect(mediaHandoffSchema.safeParse({...EMPTY_MEDIA_HANDOFF,references:"text\u0000"}).success).toBe(false);
    expect(mediaHandoffSaveSchema.safeParse({projectId:"a",expectedHandoffId:null,requestId:"a",handoff:EMPTY_MEDIA_HANDOFF,userId:"somebody"}).success).toBe(false);
  });
  it("generates a useful manual brief without inventing permissions or publishing approval",()=>{
    const brief=editorBrief({title:"Real street-food montage",originalIdea:"Show the real shoot."},{...EMPTY_MEDIA_HANDOFF,rawFolderUrl:raw,exportsFolderUrl:exports,brief:"Keep authentic reactions.",deadline:"2026-10-29",references:"Creator supplied reference",creatorNotes:"Shorten the intro"});
    expect(brief).toContain("Keep authentic reactions.");expect(brief).toContain(raw);expect(brief).toContain(exports);expect(brief).toContain("Shorten the intro");expect(brief).toContain("does not grant access");expect(brief).toContain("view-only brief access must be separately approved");expect(brief).toContain("Drive permissions are not verified");expect(brief).toContain("No social-account access or publishing approval");
  });
});
