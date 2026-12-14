import {afterEach,expect,it,vi} from "vitest";
import {displayDate,displaySchedule,displayTime} from "@/domain/display-time";
afterEach(()=>vi.unstubAllEnvs());
it("keeps a near-midnight project date identical across server and browser timezones",()=>{
 const results=["UTC","America/Los_Angeles","Asia/Kolkata"].map(zone=>{vi.stubEnv("TZ",zone);return displayDate("2026-10-28T20:00:00Z");});
 expect(new Set(results).size).toBe(1);expect(results[0]).toBe("29 Oct 2026");
});
it("does not render invalid dates or lose the capture timezone",()=>{
 expect(displayDate("bad-date")).toBe("Date unavailable");expect(displayTime("bad-date")).toBe("Time unavailable");
 expect(displayTime("2026-10-28T20:00:00Z")).toBe("2026-10-28 20:00 UTC");
});
it("uses the approved plan timezone and falls back explicitly for an invalid legacy zone",()=>{
 expect(displaySchedule("2026-10-28T20:00:00Z","Asia/Kolkata")).toContain("1:30 am");
 expect(displaySchedule("2026-10-28T20:00:00Z","invalid zone")).toBe("2026-10-28 20:00 UTC");
});
