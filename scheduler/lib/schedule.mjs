/** When runs are due. A schedule: { id, day: 0-6 (0 = Sunday), time: 'HH:MM', on, handledAt }. */

const HOUR = 3_600_000;

/** The schedule's time on the day `offset` days from now. Built from local parts, so a clock change keeps the hour. */
function onDay(s, now, offset) {
  const [h, m] = s.time.split(':').map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m);
}

export function latestTime(s, now) {
  const back = (now.getDay() - s.day + 7) % 7;
  const t = onDay(s, now, -back);
  return t <= now ? t : onDay(s, now, -back - 7);
}

export function nextTime(s, now) {
  const ahead = (s.day - now.getDay() + 7) % 7;
  const t = onDay(s, now, ahead);
  return t > now ? t : onDay(s, now, ahead + 7);
}

export const dueSchedules = (schedules, now) =>
  schedules.filter((s) => s.on && latestTime(s, now) > new Date(s.handledAt));

/** Did this run, once checked, make a run at `time` pointless? */
export function coveredBy(run, time, hours) {
  if (!run?.startedAt || !run.checkedAt) return false;
  return time >= new Date(run.startedAt) && +time <= +new Date(run.checkedAt) + hours * HOUR;
}

export const localDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
