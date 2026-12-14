import { describe, expect, it } from "vitest";
import { oauthFailureReason, providerErrorMessage } from "@/integrations/oauth-errors";

describe("OAuth provider errors", () => {
  it("reads Instagram's top-level error_message response", () => {
    expect(providerErrorMessage({ error_type: "OAuthException", code: 400, error_message: "Invalid redirect_uri" }, 400))
      .toBe("Invalid redirect_uri (code 400)");
  });

  it("reads nested Meta errors without exposing the raw response", () => {
    expect(providerErrorMessage({ error: { message: "Invalid app secret", code: 1, error_subcode: 1349152 } }, 400))
      .toBe("Invalid app secret (code 1, subcode 1349152)");
  });

  it("turns provider details into safe UI reasons", () => {
    expect(oauthFailureReason(new Error("API access blocked. (code 200)"))).toBe("meta-account-blocked");
    expect(oauthFailureReason(new Error("Invalid redirect_uri"))).toBe("redirect-uri");
    expect(oauthFailureReason(new Error("Invalid app secret"))).toBe("credentials");
    expect(oauthFailureReason(new Error("Something else"))).toBe("provider");
  });
});
