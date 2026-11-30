/**
 * Area 7 — the one-time migration to the new layout (plan Task 3), on a fixture.
 * Spec: "One-time move", "Only new events" (everything decided), "No backfill" (details done),
 * "What that leaves in this pass" (which organiser marks survive), "Organiser list and city list".
 */
import { fn, sandbox, fixture, clone, byName, result, short, TODAY, asList } from '../lib/harness.mjs';

const MIG = 'scripts/migrate/2026-11-new-flow.mjs';
const CLI = 'scripts/migrate/2026-11-new-flow.mjs';

async function migrated() {
  const migrateEvents = await fn(MIG, 'migrateEvents');
  return asList(migrateEvents(fixture('premigration/events.json').events, TODAY), 'events');
}
async function orgs() {
  const migrateOrganisers = await fn(MIG, 'migrateOrganisers');
  return asList(migrateOrganisers(fixture('premigration/registry.json').sources), 'organisers');
}
const byId = (list, id) => list.find((o) => o.id === id);
const showO = (o) => (o ? short({ tech: o.tech, reason: o.reason, judged: o.judged, titles_seen: o.titles_seen, judgeEvents: o.judgeEvents }, 150) : 'missing');

export default {
  area: '7',
  name: 'One-time migration (Task 3)',
  cases: [
    {
      id: '7.01', title: 'a hand-checked record (no feed_source) is flagged and decided',
      source: 'spec "One-time move" (marked hand_checked); "Only new events" (decided, tech, locked); plan Task 3 rules',
      async run() {
        const e = byName(await migrated(), 'Northwind DevConf');
        const ok = e && e.hand_checked === true && e.needs_curator === '' && e.page_seen === '' && e.tech_decision === true
          && e.decided_title === 'Northwind DevConf' && e.decided_on === TODAY && e.decision_reason === 'kept before the new workflow' && e.details_done === true;
        return result(ok, `hand_checked true, needs_curator "", page_seen "", tech_decision true, decided_title = name, decided_on ${TODAY}, reason "kept before the new workflow", details_done true`,
          e ? short({ hand_checked: e.hand_checked, needs_curator: e.needs_curator, page_seen: e.page_seen, tech_decision: e.tech_decision, decided_title: e.decided_title, decided_on: e.decided_on, decision_reason: e.decision_reason, details_done: e.details_done }, 220) : 'missing');
      },
    },
    {
      id: '7.02', title: 'a script-collected record is decided but not flagged hand-checked',
      source: 'plan Task 3 rules; spec "No backfill" (details done)',
      async run() {
        const e = byName(await migrated(), 'Toronto Applied ML Night');
        const ok = e && e.hand_checked !== true && e.tech_decision === true && e.decided_title === e.name && e.details_done === true && e.feed_source === 'luma';
        return result(ok, 'no hand_checked; tech_decision true; decided_title = name; details_done true; feed_source kept',
          e ? short({ hand_checked: e.hand_checked, tech_decision: e.tech_decision, decided_title: e.decided_title, details_done: e.details_done, feed_source: e.feed_source }, 200) : 'missing');
      },
    },
    {
      id: '7.03', title: 'every migrated event is decided tech (none left for the AI pass), count unchanged',
      source: 'spec "Only new events" (the pass only ever sees events first seen from then on)',
      async run() {
        const evs = await migrated();
        const hc = evs.filter((e) => e.hand_checked === true).map((e) => e.name).sort();
        const ok = evs.length === 4 && evs.every((e) => e.tech_decision === true && e.details_done === true)
          && JSON.stringify(hc) === JSON.stringify(['Harbour Hack Night', 'Northwind DevConf']);
        return result(ok, '4 events, all tech_decision true and details_done; hand-checked = Harbour Hack Night, Northwind DevConf',
          `${evs.length} events; decided ${evs.filter((e) => e.tech_decision === true).length}; details_done ${evs.filter((e) => e.details_done === true).length}; hand-checked ${short(hc, 80)}`);
      },
    },
    {
      id: '7.04', title: 'an organiser marked tech keeps the mark, tally 0, reason "marked before the new workflow"',
      source: 'spec "What that leaves in this pass" (keeps tech: true ... tally at 0 ... reason)',
      async run() {
        const list = await orgs();
        const a = byId(list, 'luma-cal:cal-evalAppliedML'), b = byId(list, 'meetup:denver-code-coffee');
        const good = (o) => o && o.tech === true && o.reason === 'marked before the new workflow' && o.judged?.tech === 0 && o.judged?.not_tech === 0
          && Array.isArray(o.titles_seen) && o.titles_seen.length === 0 && !!o.url && !('checked' in o);
        return result(good(a) && good(b), 'both: tech true, reason "marked before the new workflow", judged {0,0}, titles_seen [], url kept, no "checked"',
          `Applied ML: ${showO(a)} | Denver: ${showO(b)}`);
      },
    },
    {
      id: '7.05', title: 'a judge-each organiser loses its mark (and the judgeEvents flag)',
      source: 'spec "The other marks go: ... the 10 judge_each flags" (carried over with no mark, tally 0)',
      async run() {
        const o = byId(await orgs(), 'luma-cal:cal-evalLuckyFounders');
        return result(o && !('tech' in o) && !('judgeEvents' in o) && o.judged?.tech === 0, 'present; no tech key; no judgeEvents; judged.tech 0', showO(o));
      },
    },
    {
      id: '7.06', title: 'a banned organiser and an automatic "not tech" organiser are carried over with no mark',
      source: 'spec "The other marks go: the 132 bans, the 835 automatic not tech marks"',
      async run() {
        const list = await orgs();
        const banned = byId(list, 'meetup:eval-bonsai-claude-sessions'), auto = byId(list, 'meetup:eval-garden-club');
        const ok = banned && auto && !('tech' in banned) && !('tech' in auto) && banned.judged?.tech === 0 && auto.judged?.tech === 0 && !('checked' in auto);
        return result(ok, 'both present; no tech key (neither true nor false); judged.tech 0; "checked" dropped',
          `banned: ${showO(banned)} | auto: ${showO(auto)}`);
      },
    },
    {
      id: '7.07', title: 'CLI refuses to run when data/feeds/organisers.json already exists',
      source: 'plan Task 3 CLI (refuses to run if organisers.json exists)',
      async run() {
        const pre = fixture('premigration/events.json');
        const existing = { _about: 'already migrated', organisers: [{ id: 'meetup:x', tech: true }] };
        const s = sandbox('7.07-migrate-refuse', {
          files: { 'data/events.json': pre, 'data/feeds/registry.json': fixture('premigration/registry.json'), 'data/feeds/organisers.json': existing },
        });
        const evBefore = s.read('data/events.json'), orgBefore = s.read('data/feeds/organisers.json');
        const r = s.run(CLI);
        const same = s.read('data/events.json') === evBefore && s.read('data/feeds/organisers.json') === orgBefore;
        return result(r.code !== 0 && same, 'exit non-zero; events.json and organisers.json byte-identical',
          `exit ${r.code}; files unchanged ${same}; ${short(r.out.trim().split('\n').slice(-1)[0], 100)}`);
      },
    },
    {
      id: '7.08', title: 'CLI --dry-run writes nothing',
      source: 'plan Task 3 CLI ([--dry-run]); Task 3 Step 5',
      async run() {
        const s = sandbox('7.08-migrate-dry', {
          files: { 'data/events.json': fixture('premigration/events.json'), 'data/feeds/registry.json': fixture('premigration/registry.json') },
        });
        const evBefore = s.read('data/events.json'), regBefore = s.read('data/feeds/registry.json');
        const r = s.run(CLI, ['--dry-run']);
        const ok = r.code === 0 && s.read('data/events.json') === evBefore && s.read('data/feeds/registry.json') === regBefore
          && !s.exists('data/feeds/organisers.json') && !s.exists('data/feeds/cities.json');
        return result(ok, 'exit 0; events.json and registry.json unchanged; no organisers.json or cities.json',
          `exit ${r.code}; organisers.json ${s.exists('data/feeds/organisers.json')}; cities.json ${s.exists('data/feeds/cities.json')}; events same ${s.read('data/events.json') === evBefore}${r.code ? `; ${short(r.out.trim(), 100)}` : ''}`);
      },
    },
  ],
};
