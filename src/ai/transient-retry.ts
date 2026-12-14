/** One retry for a temporary provider outage, never access/quota/rate errors. */
export async function withTransientAIRetry<T>(operation:()=>Promise<T>){
 try{return await operation();}catch(error){
  const status=error&&typeof error==="object"&&"statusCode" in error?error.statusCode:undefined;
  if(status!==502&&status!==503&&status!==504)throw error;
  return operation();
 }
}
