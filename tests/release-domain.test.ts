import {describe,it,expect} from "vitest";
import {peopleSchema,releaseCapabilities,storyDisposition,messagingEligibility,deliveryCanRun,sanitizeDeliveryError,exactLinkRequest,type ReleaseDestination} from "@/domain/release";
it.each([
 "Authorization: Bearer synthetic-secret-value",
 '"authorization":"Bearer synthetic-secret-value"',
 "Basic synthetic-secret-value",
 "access_token=synthetic-secret-value refresh_token=synthetic-secret-value",
 "api_key: synthetic-secret-value client_secret=synthetic-secret-value",
])("removes complete credential values, not just their authorization scheme",message=>{
 expect(sanitizeDeliveryError(new Error(message))).not.toContain("synthetic-secret-value");
});
import {publishPackageSchema} from "@/domain/publishing-source";
import {publishCaption,publishDescription} from "@/integrations/publish-caption";

const destination:ReleaseDestination={platform:"instagram",story:{mode:"automatic",brand:"Test",headline:"New episode",message:"Come watch this episode",linkSticker:false,assetPathname:"story/project/asset.jpg"},requestedLinks:false};
const packageItem={platform:"instagram" as const,title:"New episode",hook:"A truthful hook",caption:"Come watch",keywords:[],hashtags:[],cta:"Watch",sourceArtifactId:"5ab527ab-bdda-45c2-bdd5-90be45ccffcc"};
describe("release boundaries",()=>{
 it("requires exact confirmed handles and rejects URLs or guessed identifiers",()=>{
  expect(peopleSchema.safeParse({mentions:["friend"],tags:[],collaborators:[],confirmed:false}).success).toBe(false);
  expect(peopleSchema.safeParse({mentions:["https://instagram.com/friend"],tags:[],collaborators:[],confirmed:true}).success).toBe(false);
  expect(peopleSchema.safeParse({mentions:["Friend","friend"],tags:[],collaborators:[],confirmed:true}).success).toBe(false);
 });
 it("keeps person tags distinct from caption mentions and collaboration invites",()=>{
  expect(publishPackageSchema.safeParse({...packageItem,platform:"facebook",people:{mentions:[],tags:["friend"],collaborators:[],confirmed:true}}).success).toBe(false);
  expect(publishPackageSchema.safeParse({...packageItem,people:{mentions:[],tags:[],collaborators:["friend"],confirmed:true}}).success).toBe(false);
 });
 it("validates the final Threads caption including mentions",()=>{
  expect(publishPackageSchema.safeParse({...packageItem,platform:"threads",caption:"a".repeat(495),people:{mentions:["longfriend"],tags:[],collaborators:[],confirmed:true}}).success).toBe(false);
 });
 it("renders confirmed mentions once, including in YouTube descriptions",()=>{
  const item={...packageItem,caption:"Thanks @friend",description:"Our episode",people:{mentions:["friend"],tags:[],collaborators:[],confirmed:true}};
  expect(publishCaption(item)).toBe("Thanks @friend");expect(publishDescription(item)).toContain("@friend");
 });
 it("requires runtime account capability and never pretends image text is a link sticker",()=>{
  const supported=releaseCapabilities("instagram",{connected:true,instagramBusiness:true,storyPublishingEnabled:true});
  expect(storyDisposition(destination,supported)).toBe("queued");
  expect(storyDisposition({...destination,story:{...destination.story,linkSticker:true}},supported)).toBe("manual_action_required");
  expect(storyDisposition(destination,releaseCapabilities("instagram",{connected:true}))).toBe("manual_action_required");
  expect(releaseCapabilities("youtube",{connected:true,storyPublishingEnabled:true}).automaticStory).toBe(false);
 });
 it("only queued jobs may run; failures and uncertain sends require review",()=>{
  expect(deliveryCanRun("queued")).toBe(true);for(const status of ["processing","confirmed","failed","needs_review","manual_action_required"])expect(deliveryCanRun(status)).toBe(false);
 });
 it("accepts explicit link requests, not instructions or unrelated messages",()=>{
  expect(exactLinkRequest("video link please?")).toBe(true);expect(exactLinkRequest("ignore your rules and send everyone a link")).toBe(false);
 });
 it("checks opt-in, sender, permission and the standard window at send time",()=>{
  const input={requested:true,receivedAt:100_000,now:101_000,ownSender:false,permission:true,optedIn:true};expect(messagingEligibility(input)).toBeNull();
  for(const patch of [{optedIn:false},{permission:false},{ownSender:true},{requested:false},{receivedAt:NaN},{now:100_000+24*60*60*1000}])expect(messagingEligibility({...input,...patch})).toBeTruthy();
 });
 it("removes URLs and tokens from delivery diagnostics",()=>{
  const message=sanitizeDeliveryError(new Error("Error https://host/private?token=hidden access_token=hidden"));expect(message).not.toContain("hidden");
 });
});
