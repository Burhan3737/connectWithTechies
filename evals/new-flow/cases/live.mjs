/**
 * Live — off by default (run.mjs --live). Uses the network.
 * A step-1 smoke run on a sandbox copy of the real data: one city, no description
 * fetch, five hand-checked pages, --dry-run. Plan Task 12 Step 3; spec "Order of a cycle" step 1.
 */
import { createHash } from 'node:crypto';
import { sandbox, result, short } from '../lib/harness.mjs';

const sha = (s) => createHash('sha1').update(s).digest('hex');

export default {
  area: 'L',
  name: 'Live step-1 smoke run (network, --live only)',
  live: true,
  cases: [
    {
      id: 'L.01', title: 'step 1 --city=Toronto --no-details --handchecked-limit=5 --dry-run exits 0 and writes nothing',
      source: 'plan Task 12 Step 3 (smoke run); Task 9 flag --handchecked-limit; Task 7 flag --no-details',
      timeout: 600_000,
      async run() {
        // A copy of the real data (minus the HTTP cache) so even a dry-run bug cannot touch the checkout.
        const s = sandbox('L.01-live-step1', { copyData: ['data/events.json', 'data/places.json', 'data/feeds', 'data/review'] });
        const watched = ['data/events.json', 'data/feeds/organisers.json', 'data/feeds/cities.json'].filter((f) => s.exists(f));
        const before = Object.fromEntries(watched.map((f) => [f, sha(s.read(f))]));
        const t0 = Date.now();
        const r = s.run('scripts/feeds/run.mjs', ['--city=Toronto', '--no-details', '--handchecked-limit=5', '--dry-run'], { timeout: 590_000, env: { TODAY: '' } });   // the real date, not the suite's fixed one
        const secs = Math.round((Date.now() - t0) / 1000);
        const changed = watched.filter((f) => !s.exists(f) || sha(s.read(f)) !== before[f]);
        const lines = r.out.split('\n').filter((l) => /gate|dropped|undecided|hand-checked|confirmed|rollover|curator|output|wrote|dry-run/i.test(l));
        return result(r.code === 0 && changed.length === 0 && watched.includes('data/events.json'),
          'exit 0; data/events.json, organisers.json, cities.json unchanged (dry run)',
          `exit ${r.code} in ${secs}s; changed ${short(changed, 80)}; ${short(lines.slice(-4).map((l) => l.trim()).join(' | '), 220)}`);
      },
    },
  ],
};
