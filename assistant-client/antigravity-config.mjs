export const CREATORCREW_HOST_TOOLS=["creatorcrew_connection_help","creatorcrew_status","creatorcrew_context","creatorcrew_contract","creatorcrew_save_idea","creatorcrew_save_plan","creatorcrew_save_reply_draft"];
export function personalClientEnvironment(source){
  const result={...source};
  for(const key of ["GEMINI_API_KEY","GOOGLE_API_KEY","GOOGLE_APPLICATION_CREDENTIALS","GOOGLE_GENAI_USE_VERTEXAI","GOOGLE_GENAI_USE_GCA","GOOGLE_CLOUD_PROJECT","GOOGLE_CLOUD_LOCATION","GOOGLE_GEMINI_BASE_URL","AGY_ADC_AUTH","GEMINI_CLI_HOME","GEMINI_FORCE_FILE_STORAGE","OPENAI_API_KEY","ANTHROPIC_API_KEY"])delete result[key];
  return result;
}
export function validatePersonalSettings(value){
  // Pinned vendor 1.4.7 removes default-valued keys on startup. Its documented
  // default is false: missing is OFF, not an authorization to spend credits.
  if(!value||![undefined,false].includes(value.useG1Credits))throw new Error("Antigravity extra AI credits must be OFF before using CreatorCrew. No request was started.");
  if(value.modelProvider||value.gcp)throw new Error("Use your personal Google sign-in, not API-key or Google Cloud billing mode. No request was started.");
  if(value.allowNonWorkspaceAccess===true||![undefined,"request-review"].includes(value.toolPermission)||["auto","accept-edits"].includes(value.agentMode))throw new Error("CreatorCrew requires review mode with non-workspace access disabled. No permissions were bypassed.");
  const deny=value.permissions?.deny??[];
  for(const action of ["read_file(*)","write_file(*)","command(*)","read_url(*)","execute_url(*)"])if(!deny.includes(action))throw new Error("The dedicated CreatorCrew file/shell/web protections are not configured. Review setup before starting.");
  return true;
}
export function validatePersonalArguments(args){
  if(args.some(arg=>arg==="--dangerously-skip-permissions"||arg.startsWith("--dangerously-skip-permissions=")||arg==="--remote-control"||arg.startsWith("--remote-control=")||arg==="--add-dir"||arg.startsWith("--add-dir=")))throw new Error("Broad permission bypass, remote control and extra directories are not part of this personal connector.");
  if(args.some((arg,index)=>arg==="--mode"&&["auto","accept-edits"].includes(args[index+1])||/^--mode=(auto|accept-edits)$/.test(arg)))throw new Error("Keep the personal CreatorCrew client in review mode.");
}
