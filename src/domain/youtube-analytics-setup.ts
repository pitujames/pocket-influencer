export type YouTubeAnalyticsSetupInfo={projectNumberHint:string|null;apiUrl:string};

/** A bounded hint, not a Cloud permission or live service-status check.
 * Never serialize the configured OAuth client ID, secret or account session.
 */
export function youtubeAnalyticsSetupInfo(clientId:unknown):YouTubeAnalyticsSetupInfo{
  const match=typeof clientId==="string"?clientId.trim().match(/^([1-9][0-9]{5,19})-[A-Za-z0-9_-]{5,200}\.apps\.googleusercontent\.com$/):null;
  const projectNumberHint=match?.[1]??null;
  const apiUrl=new URL("https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com");
  if(projectNumberHint)apiUrl.searchParams.set("project",projectNumberHint);
  return {projectNumberHint,apiUrl:apiUrl.toString()};
}
