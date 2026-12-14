/** A per-call deadline must never outlive the enclosing creator request. */
export function requestSignal(milliseconds:number,parent?:AbortSignal){
  parent?.throwIfAborted();
  const local=AbortSignal.timeout(milliseconds);
  return parent?AbortSignal.any([local,parent]):local;
}
