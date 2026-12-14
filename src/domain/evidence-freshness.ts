export function hasFreshEvidence(ids:string[],rows:Array<{id:string;expiresAt?:Date|string|null}>,now:number){
  return ids.every(id=>{const row=rows.find(item=>item.id===id);const expiry=row?.expiresAt?new Date(row.expiresAt).getTime():NaN;return Number.isFinite(expiry)&&expiry>now;});
}
