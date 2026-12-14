import {it,expect} from "vitest";
import {meetsRuntimeBaseline} from "@/domain/runtime-baseline";
it.each(["v24.22.1","24.22.2","v24.23.0"])("accepts the dated Node 24 security baseline: %s",version=>expect(meetsRuntimeBaseline(version)).toBe(true));
it.each(["v24.19.0","v24.22.0","v22.23.4","v26.12.1","v24.22.1-custom","bad"])("does not certify an old, different or unknown runtime: %s",version=>expect(meetsRuntimeBaseline(version)).toBe(false));
