export const deadline = 75;
export const lockTime = 4;
export const urgentTime = 20;

/** One processor. Medium can run during the wait only under fixed priorities. */
export function schedule(medium: number, inherited: boolean) {
  const release = (inherited ? 0 : medium) + lockTime;
  const finish = release + urgentTime;
  const runs = [
    { name: "Low", start: release - lockTime, duration: lockTime },
    { name: "Urgent", start: release, duration: urgentTime },
  ];
  if (medium > 0) {
    const job = { name: "Medium", start: inherited ? finish : 0, duration: medium };
    if (inherited) runs.push(job);
    else runs.unshift(job);
  }
  return { runs, release, finish, remaining: deadline - finish };
}
