/**
 * The list of past runs. What a run added is read from git: its commit's event data against
 * the commit before it. That is done once per commit and kept in state/added/. No AI involved.
 */
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { shownOnSite } from '../../scripts/lib/events-file.mjs';
import { git } from './publish.mjs';
import { localDate } from './schedule.mjs';
import { DAYS, MONTHS, clock, span } from './view.mjs';

const endOf = (e) => e.next_date_end || e.next_date || '';
const slim = ({ id, name, city, next_date, next_date_end, url }) => ({ id, name, city, next_date, next_date_end, url });

/** Compares what the site showed before and after. null when either side has nothing to compare. */
export function whatChanged(before, after, on) {
  const byId = (list) => new Map(list.filter(shownOnSite).map((e) => [e.id, e]));
  return compare(byId(before), byId(after), on);
}
function compare(old, now, on) {
  if (!old.size || !now.size) return null;
  return {
    finished: [...old.values()].filter((e) => !now.has(e.id) && endOf(e) < on).length,
    added: [...now.values()].filter((e) => !old.has(e.id) && endOf(e) >= on).map((e) => ({
      name: e.name, place: [e.city, span([e.next_date, e.next_date_end], true)].filter(Boolean).join(', '),
      url: /^https?:\/\//.test(e.url) ? e.url : '',
    })),
  };
}

const plural = (n, one, many) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const NOTHING = 'Nothing was published.';
const DOING = { script: 'collecting events', agents: 'the agents were checking events', checks: 'running the checks' };

/** [label, text] for a run that has no published result to show. */
function ending({ status, phase, message = '' }) {
  const said = message.includes(NOTHING) ? message : `${message} ${NOTHING}`.trim();
  switch (status) {
    case 'done': return ['No changes', 'There was nothing new to publish.'];
    case 'stopped': return ['Stopped', `Stopped while ${DOING[phase] || 'publishing'}. ${NOTHING}`];
    case 'cutoff': return ['Cut off', `The scheduler or the PC stopped while ${DOING[phase] || 'publishing'}. ${NOTHING}`];
    case 'failed': return ['Failed', said];
    case 'signedout': return ['Not finished', `Claude was signed out. ${NOTHING}`];
    case 'limit': return ['Not finished', `The Claude limit was reached. ${NOTHING}`];
    case 'deployfailed': return ['Site not updated', `${message} This run did not update the site.`.trim()];
    case 'look': case 'ready': case 'blocked': return ['Not published', said];
    default: return ['Ended early', NOTHING];                    // from before results were saved
  }
}

function duration(took) {
  const min = Math.round(Object.values(took || {}).reduce((a, b) => a + b, 0) / 60_000);
  if (!min) return '';
  return ` Took ${[min >= 60 && `${Math.floor(min / 60)} h`, min % 60 && `${min % 60} min`].filter(Boolean).join(' ')}.`;
}

const dayText = (d) => `${DAYS[d.getDay()].slice(0, 3)}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;

export function createRunList({ root, dir, state }) {
  const cacheDir = join(dir, 'added'), known = new Map();
  let filling = null, lastRead = {};

  /** Every published cycle, newest first; the day is the one in its message, which can be the day before the commit. */
  async function cycles() {
    const out = await git(root, 'log', 'origin/main', '--format=%H%x09%aI%x09%s', '--', 'data/events.json');
    return out.split('\n').flatMap((line) => {
      const [commit, iso, subject] = line.split('\t');
      const m = /^Refresh event data, ([A-Z][a-z]{2}) (\d{1,2}) cycle/.exec(subject || '');
      if (!m || !MONTHS.includes(m[1])) return [];
      const at = new Date(iso), day = new Date(at.getFullYear(), MONTHS.indexOf(m[1]), +m[2]);
      if (day > at) day.setFullYear(day.getFullYear() - 1);
      return [{ commit, at, day }];
    });
  }

  function saved(commit) {
    if (!known.has(commit)) {
      try { known.set(commit, JSON.parse(readFileSync(join(cacheDir, `${commit}.json`), 'utf8'))); } catch { return undefined; }
    }
    return known.get(commit);
  }

  /** The shown events at a commit. The last file read is kept: one cycle's "before" is the next one's "after". */
  async function shownAt(rev) {
    const blob = (await git(root, 'rev-parse', `${rev}:data/events.json`)).trim();
    if (lastRead.blob !== blob) {
      const { events } = JSON.parse(await git(root, 'cat-file', 'blob', blob));
      lastRead = { blob, shown: new Map(events.filter(shownOnSite).map((e) => [e.id, slim(e)])) };
    }
    return lastRead.shown;
  }

  async function fill(list) {
    for (const { commit, day } of list) {
      try {
        const after = await shownAt(commit), result = compare(await shownAt(`${commit}^`), after, localDate(day));
        mkdirSync(cacheDir, { recursive: true });
        const file = join(cacheDir, `${commit}.json`);
        writeFileSync(`${file}.tmp`, JSON.stringify(result));
        renameSync(`${file}.tmp`, file);
        known.set(commit, result);
      } catch (err) { console.error(`What ${commit.slice(0, 7)} added could not be read: ${err.message}`); known.set(commit, null); }
    }
    lastRead = {};
  }

  /** The scheduler's own runs, newest first, each with its commit if it published one. */
  function ownRuns(published) {
    const now = state.run, past = state.history.filter((h) => h.id !== now?.id);
    const runs = [...(now ? [now] : []), ...past.reverse()].map((r) => ({ ...r, at: new Date(r.startedAt) }));
    const ids = new Set(runs.map((r) => r.id));
    for (const f of readdirSync(dir)) {
      const m = /^run-(\d{4}-\d\d-\d\d-(\d+))\.log$/.exec(f);
      if (m && !ids.has(m[1])) runs.push({ id: m[1], at: new Date(+m[2]) });
    }
    runs.sort((a, b) => b.at - a.at);
    // Results were not saved at first: such a run published the first cycle between its start and the next run's.
    runs.forEach((r, i) => {
      if (r.status || !r.took) return;
      const c = published.findLast((p) => p.at >= r.at && (!i || p.at < runs[i - 1].at));
      if (c) Object.assign(r, { status: 'done', commit: c.commit });
    });
    return runs;
  }

  async function rows() {
    const published = await cycles(), own = ownRuns(published);
    const missing = published.filter((c) => saved(c.commit) === undefined);
    if (missing.length && !filling) filling = fill(missing).finally(() => { filling = null; });
    const mine = new Set(own.map((r) => r.commit));

    const list = [
      ...own.filter((r) => r.status !== 'running').map((r) => ({ ...r, title: `${dayText(r.at)}, ${clock(r.at)}`, how: duration(r.took) })),
      ...published.filter((c) => !mine.has(c.commit)).map((c) => ({ id: c.commit, status: 'done', commit: c.commit, at: c.at, title: dayText(c.day), how: ' Run by hand.' })),
    ].sort((a, b) => b.at - a.at);

    return { pending: missing.length > 0, rows: list.map((r) => {
      const row = { id: r.id, title: r.title };
      if (r.status !== 'done' || !published.some((c) => c.commit === r.commit)) {
        const [label, text] = ending(r);
        return { ...row, label, text, foot: r.how.trim(), commit: null, count: 0 };
      }
      const a = saved(r.commit), foot = `Published.${r.how}`;
      if (!a) return { ...row, label: a === undefined ? 'Counting…' : 'Published', text: a === undefined ? '' : 'What it added could not be counted.', foot, commit: null, count: 0 };
      const n = a.added.length;
      return { ...row, label: `${n.toLocaleString('en-US')} added`, foot, commit: r.commit, count: n,
        text: `${plural(n, 'event', 'events')} added.${a.finished ? ` ${plural(a.finished, 'finished event', 'finished events')} cleared out.` : ''}` };
    }) };
  }

  return { rows, added: async (commit) => (/^[0-9a-f]{40}$/.test(commit) ? saved(commit)?.added ?? null : null) };
}
