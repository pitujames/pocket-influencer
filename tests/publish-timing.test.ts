import {it,expect} from "vitest";
import {youtubeSchedule} from "@/domain/publish-timing";
it("never interprets an invalid or past schedule as publish now",()=>{const now=Date.parse("2026-10-08T10:00:00Z");expect(youtubeSchedule(undefined,now)).toBeUndefined();expect(()=>youtubeSchedule("invalid",now)).toThrow();expect(()=>youtubeSchedule("2026-10-08T09:00:00Z",now)).toThrow();expect(youtubeSchedule("2026-10-08T18:00:00+05:30",now)).toBe("2026-10-08T12:30:00.000Z");});
