/**
 * Area 6 — the report step's safety check and the site filter (plan Task 11).
 * Spec: "What goes" (safety check that refuses to publish a broken record), "Order of a cycle" step 4,
 * C1 ("The site shows an event only if it is decided tech").
 */
import { sandbox, fixture, slimDataset, clone, byName, result, short, asList } from '../lib/harness.mjs';

/**
 * A report sandbox. The baseline ("last published version") is the fixture
 * events file, stored as a git *tree* (git write-tree needs no commit and so no
 * identity) and passed with --since <tree>.
 */
function reportBox(label, mutate) {
  const base = fixture('events.json');
  const s = sandbox(label, {
    files: {
      'data/events.json': base,
      'data/feeds/organisers.json': fixture('organisers.json'),
      'data/feeds/last-run.json': fixture('last-run.json'),
    },
  });
  s.git(['add', 'data/events.json']);
  const tree = s.git(['write-tree']);
  const now = clone(base);
  if (mutate) mutate(now.events);
  s.write('data/events.json', now);
  return { s, tree };
}
const runReport = ({ s, tree }) => s.run('scripts/report.mjs', ['--since', tree]);
const tail = (r) => short(r.out.trim().split('\n').filter(Boolean).slice(-2).join(' | '), 140);

export default {
  area: '6',
  name: 'Report and site (Task 11)',
  cases: [
    {
      id: '6.01', title: 'slimDataset ships only tech_decision === true events (hand-checked or script)',
      source: 'plan Review Focus 5; spec C1 (undecided and not-tech stay hidden)',
      async run() {
        const raw = fixture('events.json');
        raw.events = [
          { ...raw.events[0] },                                                   // hand-checked, true
          { ...raw.events[3] },                                                   // script, true
          { ...raw.events[6] },                                                   // script, false
          { ...raw.events[4] },                                                   // script, undecided (no field)
          { ...raw.events[5], tech_decision: 'true' },                            // a string is not a decision
        ];
        raw.event_count = raw.events.length;
        const out = slimDataset(JSON.stringify(raw));
        const names = (out.events || []).map((e) => e.name).sort();
        const want = ['Northwind DevConf', 'Toronto Applied ML Night'];
        return result(JSON.stringify(names) === JSON.stringify(want) && out.event_count === 2,
          `ships ${want.join(', ')}; event_count 2`, `ships ${short(names, 120)}; event_count ${out.event_count}`);
      },
    },
    {
      id: '6.02', title: 'report on a clean dataset exits 0 and writes CHANGES.md and refresh-history.json',
      source: 'spec "Order of a cycle" step 4 (report writes CHANGES.md and a refresh-history row)',
      async run() {
        const box = reportBox('6.02-report-clean', (evs) => {
          // one ordinary change so there is something to report: a new decided event
          evs.push({ ...clone(evs[3]), name: 'Toronto Kubernetes Night', feed_id: 'luma:evt-evalNew', url: 'https://luma.com/eval-new', source: 'https://luma.com/eval-new', decided_title: 'Toronto Kubernetes Night' });
        });
        const r = runReport(box);
        const md = box.s.exists('data/review/CHANGES.md') ? box.s.read('data/review/CHANGES.md') : '';
        const hist = box.s.exists('data/review/refresh-history.json');
        return result(r.code === 0 && md.includes('Toronto Kubernetes Night') && hist,
          'exit 0; CHANGES.md lists "Toronto Kubernetes Night"; refresh-history.json written',
          `exit ${r.code}; CHANGES.md ${md ? (md.includes('Toronto Kubernetes Night') ? 'lists it' : 'does not list it') : 'missing'}; history ${hist}; ${tail(r)}`);
      },
    },
    {
      id: '6.03', title: 'safety check: a shipped record in Mexico makes the report exit non-zero, naming it',
      source: 'spec "a safety check that refuses to publish a broken record" (country other than the US or Canada)',
      async run() {
        const box = reportBox('6.03-report-mexico', (evs) => {
          Object.assign(byName(evs, 'Toronto Applied ML Night'), { city: 'Monterrey', region: 'Nuevo Leon', country: 'Mexico' });
        });
        const r = runReport(box);
        return result(r.code !== 0 && r.out.includes('Toronto Applied ML Night'), 'exit non-zero; output names "Toronto Applied ML Night"',
          `exit ${r.code}; named ${r.out.includes('Toronto Applied ML Night')}; ${tail(r)}`);
      },
    },
    {
      id: '6.04', title: 'safety check ignores broken records that do not ship (tech_decision false or undecided)',
      source: 'plan Task 11 test (passes when that record is tech_decision: false); spec C1',
      async run() {
        const box = reportBox('6.04-report-hidden', (evs) => {
          Object.assign(byName(evs, 'Sunset Founders Poker'), { country: 'Mexico' });       // decided false
          Object.assign(byName(evs, 'Rust Belt Startup Mixer'), { url: 'not a link' });     // undecided
        });
        const r = runReport(box);
        return result(r.code === 0, 'exit 0', `exit ${r.code}; ${tail(r)}`);
      },
    },
    {
      id: '6.05', title: 'safety check: a shipped record with no http(s) link, or no city, fails the report',
      source: 'spec "safety check" (no name, no link, no city, a country other than the US or Canada)',
      async run() {
        const a = runReport(reportBox('6.05a-report-nolink', (evs) => { byName(evs, 'Harbour Hack Night').url = 'harbour-hack.example'; }));
        const b = runReport(reportBox('6.05b-report-nocity', (evs) => { byName(evs, 'Frostbyte Hacks').city = ''; }));
        return result(a.code !== 0 && a.out.includes('Harbour Hack Night') && b.code !== 0 && b.out.includes('Frostbyte Hacks'),
          'both exit non-zero, each naming its record', `no link: exit ${a.code}, named ${a.out.includes('Harbour Hack Night')} | no city: exit ${b.code}, named ${b.out.includes('Frostbyte Hacks')}`);
      },
    },
  ],
};
