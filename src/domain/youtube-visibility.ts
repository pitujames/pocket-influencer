export type YouTubeStatus={privacyStatus?:string;uploadStatus?:string;publishAt?:string};
export type YouTubeDeliveryState="published"|"scheduled"|"uploaded_private"|"uploaded_unlisted"|"processing"|"needs_review";
export const YOUTUBE_PENDING_STATES=["scheduled","uploaded_private","uploaded_unlisted","processing","needs_review"];
export function youtubePubliclyAvailable(status:YouTubeStatus|undefined){
  return status?.privacyStatus==="public"&&status.uploadStatus==="processed";
}
/** Requested visibility is not proof of the provider's actual visibility. */
export function youtubeDeliveryState(status:YouTubeStatus|undefined,publishAt?:string):YouTubeDeliveryState{
  if(!status||["failed","rejected","deleted"].includes(status.uploadStatus??""))return "needs_review";
  if(youtubePubliclyAvailable(status))return "published";
  if(publishAt){
    return status.privacyStatus==="private"&&status.publishAt&&Date.parse(status.publishAt)===Date.parse(publishAt)?"scheduled":"needs_review";
  }
  if(status.privacyStatus==="private")return "uploaded_private";
  if(status.privacyStatus==="unlisted")return "uploaded_unlisted";
  if(status.privacyStatus==="public")return "processing";
  return "needs_review";
}
export function youtubeDeliveryMessage(status:string){
  if(status==="published")return "YouTube confirmed the video is public and processed.";
  if(status==="scheduled")return "YouTube confirmed the schedule. The video is not public yet.";
  if(status==="uploaded_private")return "Uploaded privately. Make it public in YouTube Studio when ready, then check public status here. No announcement is released yet.";
  if(status==="uploaded_unlisted")return "Uploaded unlisted. Anyone with the link can view it, but it is not a public release. No announcement is released yet.";
  if(status==="processing")return "YouTube is still processing this upload. Check public status shortly; do not upload again.";
  return "YouTube received the upload, but its public visibility or schedule was not confirmed. Check YouTube Studio before any retry.";
}
