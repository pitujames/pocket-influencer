import {describe,expect,it,vi} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import type {loadDiscoveryForOwner} from "@/data/discovery";
vi.mock("next/navigation",()=>({useRouter:()=>({push:vi.fn(),refresh:vi.fn()})}));
vi.mock("@/app/actions/discovery",()=>({saveDiscoveryAction:vi.fn(),useDiscoveryAction:vi.fn()}));
vi.mock("@/app/actions/channel-links",()=>({saveChannelLinksAction:vi.fn()}));
vi.mock("@/app/actions/channel-intelligence",()=>({refreshDNAResearchAction:vi.fn()}));
import {NicheDiscovery} from "@/components/NicheDiscovery";
import {ChannelLinksSettings} from "@/components/ChannelLinksSettings";
const data:NonNullable<Awaited<ReturnType<typeof loadDiscoveryForOwner>>>={channel:{id:"00000000-0000-4000-8000-000000000001",name:"Example",niche:"Local food",audience:"Local people",languages:["Hinglish"],regions:["Thane"],updatedAt:"2026-10-27T06:00:00Z"},findings:[],sources:[],limit:120};
describe("niche desk presentation",()=>{
  it("has exactly the two requested content sections, no fabricated feed or third content section",()=>{const html=renderToStaticMarkup(createElement(NicheDiscovery,{data,now:Date.parse("2026-10-27T06:00:00Z")}));expect(html.match(/<section\b/g)).toHaveLength(2);expect(html).toContain("Trending in my niche");expect(html).toContain("Outliers in my niche");expect(html).toContain("Small · under 100K");expect(html).toContain("Nothing here is labelled live");});
  it("renders useful empty states, no paid run and explicit manual/native import",()=>{const html=renderToStaticMarkup(createElement(NicheDiscovery,{data,now:Date.parse("2026-10-27T06:00:00Z")}));expect(html).toContain("No model calls or paid research run");expect(html).toContain("A trend needs evidence");expect(html).toContain("Big views aren’t the whole story");expect(html).not.toContain("Guaranteed");});
  it("official profiles require confirmation and do not pretend to connect accounts or update posts",()=>{const html=renderToStaticMarkup(createElement(ChannelLinksSettings,{channel:data.channel,saved:null}));expect(html).toContain("These are not account connections or permissions");expect(html).toContain("not clickable links");expect(html).toContain("confirm they belong");expect(html).toContain("disabled");});
});
vi.mock("@/app/actions/connected-research",()=>({refreshConnectedResearchAction:vi.fn()}));
