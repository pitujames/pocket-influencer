import {describe,expect,it} from "vitest";
import {youtubeDeliveryMessage,youtubeDeliveryState,youtubePubliclyAvailable} from "@/domain/youtube-visibility";
import {UploadValidationError,uploadFailureMessage} from "@/domain/upload-errors";

describe("confirmed YouTube visibility, not requested visibility",()=>{
 it("requires both public visibility and completed processing",()=>{
  expect(youtubePubliclyAvailable({privacyStatus:"public",uploadStatus:"processed"})).toBe(true);
  expect(youtubePubliclyAvailable({privacyStatus:"public",uploadStatus:"uploaded"})).toBe(false);
  expect(youtubePubliclyAvailable({privacyStatus:"private",uploadStatus:"processed"})).toBe(false);
  expect(youtubePubliclyAvailable(undefined)).toBe(false);
 });
 it.each(["private","unlisted"])("does not turn a confirmed %s upload into a public release",privacyStatus=>{
  expect(youtubeDeliveryState({privacyStatus,uploadStatus:"processed"})).toBe(`uploaded_${privacyStatus}`);
  expect(youtubeDeliveryMessage(`uploaded_${privacyStatus}`)).not.toContain("public and processed");
 });
 it("holds missing, rejected and still-processing confirmations without claiming failure or public success",()=>{
  expect(youtubeDeliveryState(undefined)).toBe("needs_review");
  expect(youtubeDeliveryState({privacyStatus:"public",uploadStatus:"rejected"})).toBe("needs_review");
  expect(youtubeDeliveryState({privacyStatus:"public",uploadStatus:"uploaded"})).toBe("processing");
  expect(youtubeDeliveryState({privacyStatus:"public",uploadStatus:"processed"})).toBe("published");
 });
 it("requires the provider to confirm the exact scheduled release",()=>{
  const at="2026-11-10T09:00:00Z";
  expect(youtubeDeliveryState({privacyStatus:"private",uploadStatus:"uploaded",publishAt:"2026-11-10T09:00:00.000Z"},at)).toBe("scheduled");
  expect(youtubeDeliveryState({privacyStatus:"private",uploadStatus:"uploaded"},at)).toBe("needs_review");
  expect(youtubeDeliveryState({privacyStatus:"private",uploadStatus:"uploaded",publishAt:"2026-11-10T10:00:00Z"},at)).toBe("needs_review");
 });
 it("never returns raw storage failures, credentials or signed media URLs to upload clients",()=>{
  const fallback="Upload could not be confirmed. Refresh before retrying.";
  const error=new Error("Storage failed: Authorization: Bearer hidden-key https://private.invalid/file?token=hidden");
  expect(uploadFailureMessage(error,fallback)).toBe(fallback);
  expect(uploadFailureMessage(new UploadValidationError("Sign in first."),fallback)).toBe("Sign in first.");
 });
});
