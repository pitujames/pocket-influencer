export function youtubeSchedule(value: string | undefined, now=Date.now()) {
  if(!value)return undefined;
  const time=Date.parse(value);
  if(!Number.isFinite(time)||time<now+10*60_000)throw new Error("Choose a publishing time at least 10 minutes from now.");
  return new Date(time).toISOString();
}
