import type {YouTubeAnalyticsSetupInfo} from "@/domain/youtube-analytics-setup";

export function YouTubeAnalyticsSetup({setup}:{setup:YouTubeAnalyticsSetupInfo}){
  return <section aria-label="Original YouTube analytics project setup" style={{marginTop:16,fontSize:14}}>
    <h3>Use the Google login project—not the Gemini API project.</h3>
    {setup.projectNumberHint?<p>Project number hint from this app's configured Google login: <strong>{setup.projectNumberHint}</strong>. Confirm the number in Google Cloud before making any change; this hint is not a live service check.</p>:<p>The original Google login project could not be identified here. Ask the app operator to confirm it; do not select a convenient Gemini project or create a replacement.</p>}
    <details><summary>Three setup checks · no activation from this page</summary><ol>
      <li>Use an existing administrator login for the original project. Ordinary creators should ask the app operator; they do not need to create their own Cloud app.</li>
      <li>Review YouTube Analytics API in that exact project. Enabled in a different project does not fix this connection. Do not create a new API key, change OAuth credentials or click a trial/upgrade.</li>
      <li>If billing, new Terms, extra access or a security alert is requested, stop for the owner. After setup, return here and use the metrics-only sync—not AI generation—to verify a fresh result.</li>
    </ol></details>
    <a className="btn" href={setup.apiUrl} target="_blank" rel="noopener noreferrer">{setup.projectNumberHint?"Review original project's API page":"Open API page · confirm project with operator"}</a>
    <p className="muted">This page does not activate services, accept Terms, grant access or promise free usage. A saved Cloud status is not proof that a fresh watch-time query succeeds.</p>
  </section>;
}
