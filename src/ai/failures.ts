export type AIFailure="quota"|"rate_limit"|"credentials"|"unavailable";

/** Inspect provider errors locally; never return the raw body, request or key. */
export function classifyAIFailure(error:unknown):AIFailure {
  let status=0;
  const messages:string[]=[];
  for(let current=error,i=0;current&&i<4;i++){
    if(typeof current!=="object")break;
    const item=current as Record<string,unknown>;
    status ||= Number(item.statusCode??0);
    for(const key of ["message","code","responseBody"])if(typeof item[key]==="string")messages.push(item[key].slice(0,6000));
    current=item.cause;
  }
  const text=messages.join(" ");
  if(/insufficient_quota|exceeded your current quota|limit:\s*0\b|quota.{0,50}(?:zero|not available)|billing.{0,35}(?:not enabled|disabled)/i.test(text))return "quota";
  if(status===401||status===403||/invalid.?api.?key|unauthori[sz]ed/i.test(text))return "credentials";
  if(status===429||/rate.?limit|resource.?exhaust/i.test(text))return "rate_limit";
  return "unavailable";
}

export function aiFailureMessage(error:unknown) {
  switch(classifyAIFailure(error)){
    case "quota":return "Your API project has no available generation quota. Check credits and model access with your provider; reconnecting the same key will not fix this. Your work is safe.";
    case "rate_limit":return "Your provider is rate-limiting requests right now. Wait before retrying and check your API limits. Your saved connection and work are safe.";
    case "credentials":return "Your provider rejected generation access. Check the API key and model permissions in AI Brain.";
    default:return "Your provider did not finish the generation test. It may be busy or unreachable. Your connection and saved work are safe.";
  }
}
