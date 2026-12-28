/** A throwaway project with its own remote, and stand-ins for npm and claude. No network. */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { config } from '../config.mjs';

const REPO = new URL('../../', import.meta.url);
const sample = JSON.parse(readFileSync(new URL('data/events.json', REPO), 'utf8')).events
  .find((e) => e.hand_checked && e.next_date > '2027-02-01' && e.next_date < '2028-01-01');
export const event = (name, o = {}) => ({ ...sample, name, id: name.toLowerCase(), next_date: '2027-04-09', next_date_end: '2027-04-11', status: 'upcoming', ...o });

// One script plays every command. scenario.json says how each behaves: { exit, sleep, say, events, health }.
const FAKE = `
import { readFileSync, writeFileSync, appendFileSync, existsSync, readdirSync } from 'node:fs';
const name = process.argv[2];
appendFileSync('calls.log', name + '\\n');
if (name === 'agents') { let p = ''; for await (const c of process.stdin) p += c; writeFileSync('prompt.txt', p); }
const s = JSON.parse(readFileSync('scenario.json', 'utf8'))[name] || {};
// The write guard: refuses the first time, or every time.
if (s.guard) {
  const nth = readFileSync('calls.log', 'utf8').split('\\n').filter((l) => l === name).length;
  if (s.guard === 'always' || nth === 1) { console.error('data/events.json changed since it was read; nothing was written. Run this step again.'); process.exit(name === 'refresh' ? 3 : 1); }
}
if (s.sleep) await new Promise((r) => setTimeout(r, s.sleep));
if (s.events) writeFileSync('data/events.json', JSON.stringify({ events: s.events }));
for (const [f, v] of Object.entries(s.files || {})) writeFileSync(f, v);
if (s.bySource) { const h = JSON.parse(readFileSync('data/feeds/run-history.json', 'utf8')); writeFileSync('data/feeds/run-history.json', JSON.stringify([...h, { run_on: '2026-12-26', discover: true, bySource: s.bySource }])); }
if (name === 'refresh') writeFileSync('data/feeds/last-run.json', JSON.stringify({ health: s.health || [] }));
if (name === 'apply' && !s.exit) {
  const { applyOps, appliedLines, appendApplied } = await import(${JSON.stringify(new URL('scripts/lib/patch.mjs', REPO).href)});
  let { events } = JSON.parse(readFileSync('data/events.json', 'utf8'));
  for (const f of readdirSync('data/review').filter((x) => x.endsWith('-fixes.json'))) {
    const r = applyOps(events, JSON.parse(readFileSync('data/review/' + f, 'utf8')), { file: f, today: '2026-12-26' });
    events = r.events; appendApplied('data/review/APPLIED.md', [...appliedLines(r.applied, r.refused), f + ': FILE done'], '2026-12-26');
  }
  writeFileSync('data/events.json', JSON.stringify({ events }));
}
if (name === 'agents') console.log(JSON.stringify({ type: 'result', is_error: !!s.error, result: s.error || s.say || 'All done.\\nCYCLE DONE', total_cost_usd: 1.5, usage: { output_tokens: 10 } }));
else if (name === 'auth') console.log(JSON.stringify({ loggedIn: s.loggedIn !== false }));
else console.log(s.say || name + ' ok');
process.exit(s.exit || 0);
`;

const gitIn = (root) => (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const putIn = (root) => (f, v) => writeFileSync(join(root, f), typeof v === 'string' ? v : JSON.stringify(v));

/** Made once and copied for each test: starting git a dozen times per test is what is slow. */
let made = null;
function template() {
  if (made) return made;
  const base = mkdtempSync(join(tmpdir(), 'scheduler-run-')), root = join(base, 'repo');
  const git = gitIn(root), put = putIn(root);
  for (const d of ['data/review', 'data/feeds', '.claude/skills/refresh-events']) mkdirSync(join(root, d), { recursive: true });
  put('fake.mjs', FAKE); put('.claude/skills/refresh-events/SKILL.md', 'x'); put('.gitignore', 'calls.log\nprompt.txt\nscenario.json\nstate/\ndata/feeds/last-run.json\n');
  put('package.json', { scripts: { refresh: 'x' } });
  put('data/events.json', { events: [event('HackKU'), event('Steady')] });
  put('data/feeds/run-history.json', [{ run_on: '2026-12-23', discover: true, bySource: { bevy: 234 } }]);
  put('scenario.json', {});
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', join(base, 'remote.git')]);
  git('init', '-q', '-b', 'main'); git('config', 'user.name', 'Tester'); git('config', 'user.email', 'tester@example.invalid');
  git('add', '.'); git('commit', '-qm', 'start'); git('remote', 'add', 'origin', join(base, 'remote.git')); git('push', '-q', '-u', 'origin', 'main');
  process.on('exit', () => rmSync(base, { recursive: true, force: true }));
  return (made = base);
}

export function fakeProject() {
  const base = mkdtempSync(join(tmpdir(), 'scheduler-run-')), root = join(base, 'repo');
  cpSync(template(), base, { recursive: true });
  const git = gitIn(root), put = putIn(root);
  git('remote', 'set-url', 'origin', join(base, 'remote.git'));
  const cmd = (n) => `"${process.execPath}" fake.mjs ${n}`;
  return {
    root, git, put, base,
    scenario: (s) => put('scenario.json', s),
    calls: () => (existsSync(join(root, 'calls.log')) ? readFileSync(join(root, 'calls.log'), 'utf8').trim().split('\n') : []),
    prompt: () => readFileSync(join(root, 'prompt.txt'), 'utf8'),
    config: { ...config, commands: Object.fromEntries(['refresh', 'agents', 'auth', 'report', 'test', 'apply'].map((n) => [n, cmd(n)])) },
    remove: () => rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }),
  };
}
