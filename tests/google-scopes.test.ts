import {describe,expect,it} from "vitest";
import {hasGoogleScope,parseGoogleScopes} from "@/domain/google-scopes";

describe("saved Google permissions",()=>{
  const analytics="https://www.googleapis.com/auth/yt-analytics.readonly";
  it("recognizes the mixed comma/space format returned by a linked Google account",()=>{
    const saved=`openid https://www.googleapis.com/auth/userinfo.profile,https://www.googleapis.com/auth/youtube.upload,${analytics},openid`;
    expect(hasGoogleScope(saved,analytics)).toBe(true);
    expect(parseGoogleScopes(saved)).toEqual(["openid","https://www.googleapis.com/auth/userinfo.profile","https://www.googleapis.com/auth/youtube.upload",analytics]);
  });
  it("handles a standard token response without inventing missing permission",()=>{
    expect(hasGoogleScope(`openid\t${analytics}\n`,analytics)).toBe(true);
    expect(hasGoogleScope("openid profile",analytics)).toBe(false);
    expect(parseGoogleScopes(null)).toEqual([]);
    expect(parseGoogleScopes(undefined)).toEqual([]);
  });
  it("requires the exact provider scope, including when another value contains its text",()=>{
    expect(hasGoogleScope(`${analytics}.extra`,analytics)).toBe(false);
    expect(hasGoogleScope(`https://example.com/?scope=${analytics}`,analytics)).toBe(false);
  });
});
