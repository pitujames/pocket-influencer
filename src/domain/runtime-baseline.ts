// A dated minimum, not a claim that no later vulnerabilities exist.
// https://nodejs.org/en/blog/release/v24.22.1 (21 October 2026)
export function meetsRuntimeBaseline(version:string){
  const match=/^v?(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if(!match||Number(match[1])!==24)return false;
  return Number(match[2])>22||(Number(match[2])===22&&Number(match[3])>=1);
}
