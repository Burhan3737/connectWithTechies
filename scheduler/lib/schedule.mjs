/** When runs are due. A schedule: { id, days: [0-6] (0 = Sunday), times: ['HH:MM'], on, handledAt }. */

const HOUR = 3_600_000;

/** Schedules used to hold one day and one time. */
export const upToDate = ({ day, time, ...s }) => ({ ...s, days: s.days ?? [day], times: s.times ?? [time] });

/** A time on the day `offset` days from now. Built from local parts, so a clock change keeps the hour. */
function onDay(time, now, offset) {
  const [h, m] = time.split(':').map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m);
}

export function latestTime(s, now) {
  return new Date(Math.max(...s.days.flatMap((day) => s.times.map((time) => {
    const back = (now.getDay() - day + 7) % 7, t = onDay(time, now, -back);
    return t <= now ? t : onDay(time, now, -back - 7);
  }))));
}

export function nextTime(s, now) {
  return new Date(Math.min(...s.days.flatMap((day) => s.times.map((time) => {
    const ahead = (day - now.getDay() + 7) % 7, t = onDay(time, now, ahead);
    return t > now ? t : onDay(time, now, ahead + 7);
  }))));
}

export const dueSchedules = (schedules, now) =>
  schedules.filter((s) => s.on && latestTime(s, now) > new Date(s.handledAt));

/**
 * Did this run, once checked, make a run at `time` pointless? A run started by hand or
 * late also covers the hours after it. One that started on time does not: the next time
 * was chosen knowing about it.
 */
export function coveredBy(run, time, hours) {
  if (!run?.startedAt || !run.checkedAt) return false;
  return time >= new Date(run.startedAt) && +time <= +new Date(run.checkedAt) + (run.onTime ? 0 : hours * HOUR);
}

export const localDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
