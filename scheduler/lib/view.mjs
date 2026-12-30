/** What the page says: one headline, one line, at most two buttons. */
import { nextTime } from './schedule.mjs';

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const clock = (d) => `${d.getHours() % 12 || 12}${d.getMinutes() ? `:${String(d.getMinutes()).padStart(2, '0')}` : ''} ${d.getHours() < 12 ? 'am' : 'pm'}`;

function nextText(schedules, now) {
  const next = schedules.filter((s) => s.on).map((s) => nextTime(s, now)).sort((a, b) => a - b)[0];
  if (!next) return 'No schedule is on';
  const days = Math.round((new Date(next.getFullYear(), next.getMonth(), next.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
  const day = days === 0 ? (next.getHours() >= 18 ? 'tonight' : 'today') : days === 1 ? 'tomorrow' : days === 7 ? `next ${DAYS[next.getDay()]}` : DAYS[next.getDay()];
  return `Next run: ${day}, ${clock(next)}`;
}

/** ['2027-04-09', '2027-04-11'] -> 'Apr 9 to 11'; the year only where asked, or where the two differ. */
export function span([a, b], withYear) {
  if (!a) return 'no date';
  const p = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m: MONTHS[m - 1], d }; };
  const s = p(a), e = b && b !== a ? p(b) : null;
  if (!e) return `${s.m} ${s.d}${withYear ? `, ${s.y}` : ''}`;
  if (s.y !== e.y) return `${s.m} ${s.d}, ${s.y} to ${e.m} ${e.d}, ${e.y}`;
  return `${s.m} ${s.d} to ${s.m === e.m ? '' : `${e.m} `}${e.d}${withYear ? `, ${s.y}` : ''}`;
}

function changeText({ kind, from, to }) {
  if (kind === 'removed') return `${span(from, true)}, removed`;
  const sameYear = from[0].slice(0, 4) === to[0].slice(0, 4);
  return `${span(from, !sameYear)}, now ${span(to, true)}`;
}

const STEPS = ['script', 'agents', 'checks'];
const STEP_TEXT = { script: 'collecting events', agents: 'agents checking events', checks: 'running the checks' };

/** From how long each step took on the last run. */
function timeLeft(run, history, now) {
  const last = [...history].reverse().find((h) => STEPS.every((s) => h.took?.[s]));
  if (!last) return '';
  const rest = STEPS.slice(STEPS.indexOf(run.phase)).reduce((n, s) => n + last.took[s], 0) - (now - new Date(run.phaseStartedAt));
  const min = Math.max(1, Math.round(rest / 60_000));
  return ` About ${min < 90 ? `${min} min` : `${Math.round(min / 60)} hours`} left.`;
}

const button = (label, action) => ({ label, action });

export function viewOf({ schedules, run, deploy = null, history = [] }, now) {
  const warn = (title, text, ...buttons) => ({ title, text, warn: true, buttons, changes: [] });
  switch (run?.status) {
    case 'running':
      if (!STEPS.includes(run.phase)) {
        return { title: 'Publishing', text: 'Sending the new data to the live site.', warn: false, buttons: [], changes: [] };
      }
      return { title: 'Running', text: `Step ${STEPS.indexOf(run.phase) + 1} of 3: ${STEP_TEXT[run.phase]}.${timeLeft(run, history, now)}`,
        warn: false, buttons: [button('Stop', 'stop')], changes: [] };
    case 'ready': {
      const n = run.changes.length;
      const text = run.message || (n === 0 ? 'No coming dates changed.' : n === 1 ? 'Check this change first.' : `Check these ${n} changes first.`);
      return { ...warn('Ready to publish', text, button('Publish', 'publish')),
        changes: run.changes.map((c) => ({ key: c.key, name: c.name, city: c.city, text: changeText(c), url: /^https?:\/\//.test(c.url) ? c.url : '', undone: run.undone.includes(c.key) })) };
    }
    case 'look': return warn('Looks incomplete', `${run.message} Nothing was published.`, button('Run again', 'run'), button('Review anyway', 'review'));
    case 'blocked': return warn("Can't publish yet", run.message, button('Check again', 'resume'));
    case 'failed': return warn('Run failed', run.message, button('Try again', 'resume'));
    case 'cutoff': return warn('Run was cut off', 'The scheduler or the PC stopped partway through.', button('Continue', 'resume'));
    case 'signedout': return warn('Claude is signed out', 'Sign in to Claude Code, then continue.', button('Continue', 'resume'));
    case 'limit': return warn('Claude limit reached', run.message, button('Continue', 'resume'));
    case 'deployfailed': return warn('Site did not update', `${run.message} The old version is still live.`, button('Try again', 'publish'));
    default:
      if (deploy?.state === 'failed') return warn('Site did not update', `${deploy.message} GitHub Pages still shows the old events.`, button('Try again', 'retryDeploy'), button('Run now', 'run'));
      if (deploy) return { title: 'Waiting for GitHub', text: `The new events are pushed. The site updates when GitHub is done. ${nextText(schedules, now)}`, warn: false, buttons: [button('Run now', 'run')], changes: [] };
      return { title: 'All good', text: nextText(schedules, now), warn: false, buttons: [button('Run now', 'run')], changes: [] };
  }
}
