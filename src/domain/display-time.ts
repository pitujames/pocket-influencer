/** Stable between server and browser; never depends on machine locale/timezone. */
export function displayTime(value:Date|string){
  const date=new Date(value);return Number.isFinite(date.getTime())?`${date.toISOString().slice(0,16).replace("T"," ")} UTC`:"Time unavailable";
}
/** The same calendar date on the cloud server and the creator's browser. */
export function displayDate(value:Date|string){
  const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Kolkata"}):"Date unavailable";
}
export function displaySchedule(value:Date|string,timeZone:string){
  const date=new Date(value);if(!Number.isFinite(date.getTime()))return "Time unavailable";
  try{return date.toLocaleString("en-IN",{weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit",timeZone,timeZoneName:"short"});}
  catch{return displayTime(value);}
}
