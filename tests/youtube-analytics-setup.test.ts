import {describe,it,expect} from "vitest";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {youtubeAnalyticsSetupInfo} from "@/domain/youtube-analytics-setup";
import {YouTubeAnalyticsSetup} from "@/components/YouTubeAnalyticsSetup";

describe("original Google login project guidance",()=>{
  it("uses only a bounded numeric hint from the configured client without serializing the client",()=>{
    const client="123456789012-fictional-client.apps.googleusercontent.com";
    const info=youtubeAnalyticsSetupInfo(client);
    expect(info.projectNumberHint).toBe("123456789012");
    expect(new URL(info.apiUrl).searchParams.get("project")).toBe("123456789012");
    expect(JSON.stringify(info)).not.toContain("fictional-client");
    const html=renderToStaticMarkup(createElement(YouTubeAnalyticsSetup,{setup:info}));
    expect(html).toContain("123456789012");expect(html).toContain("not a live service check");
    expect(html).toContain("not the Gemini API project");expect(html).toContain("Enabled in a different project");
    expect(html).toContain("billing, new Terms, extra access or a security alert");
    expect(html).toContain("does not activate services");expect(html).toContain("metrics-only sync");
    expect(html).not.toContain(client);expect(html).not.toContain("<button");
  });
  it.each([undefined,null,7,"","not-configured","client.apps.googleusercontent.com","000000-abcde.apps.googleusercontent.com","123456789012-abcde.apps.googleusercontent.com.evil.test","123456789012-abcde.apps.googleusercontent.com?secret=test","../credential"])("does not guess a project or propagate an invalid value: %s",value=>{
    const info=youtubeAnalyticsSetupInfo(value);
    expect(info.projectNumberHint).toBeNull();expect(new URL(info.apiUrl).search).toBe("");
    const html=renderToStaticMarkup(createElement(YouTubeAnalyticsSetup,{setup:info}));
    expect(html).toContain("could not be identified");expect(html).toContain("ask the app operator");
  });
});
