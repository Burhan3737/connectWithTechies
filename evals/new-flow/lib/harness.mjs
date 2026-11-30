/**
 * Shared plumbing for the new-flow eval suite.
 *
 * - Library functions are imported from a *copy* of the repo's scripts/, agent/
 *   and web/build/ (the "lib box"), never from the checkout itself, so a library
 *   that reads or writes a default path under data/ can only ever touch the copy.
 * - Every CLI case runs in its own sandbox: a fresh copy of the same code, a
 *   data/ made only of eval fixtures, and its own `git init`, so any git command
 *   a script runs stays inside the sandbox.
 * - Sandboxes live under <repo>/.agentTempWork/evals/sandboxes/ (gitignored) and
 *   are deleted at the end of a run unless --keep is given.
 *
 * A function or CLI the implementation does not provide raises NotImplemented,
 * which the runner prints as `ERROR ... not implemented: <name>`.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync, execFileSync } from 'node:child_process';

export const EVAL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const REPO = resolve(EVAL_DIR, '..', '..');
export const FIX = join(EVAL_DIR, 'fixtures');
/** The suite's "today". Every fixture date is relative to it. */
export const TODAY = '2026-12-04';
// scripts/lib/today.mjs honours TODAY, so library code imported in-process sees the same day as the CLIs.
process.env.TODAY = TODAY;

export class NotImplemented extends Error {
  constructor(name) { super(`not implemented: ${name}`); this.notImplemented = true; }
}

/* ---- small utilities ---------------------------------------------------- */

export const clone = (x) => structuredClone(x);
export const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const fixture = (rel) => readJson(join(FIX, rel));
export const fixtureText = (rel) => readFileSync(join(FIX, rel), 'utf8');
/** Fixture events (array), fresh copy each call. */
export const fixtureEvents = () => fixture('events.json').events;
export const fixtureOrganisers = () => fixture('organisers.json').organisers;
export const byName = (events, name) => (events || []).find((e) => e && e.name === name);
export const byFeedId = (events, id) => (events || []).find((e) => e && e.feed_id === id);
export const isDecided = (e) => !!e && typeof e.tech_decision === 'boolean';
/** A list that may come back bare or wrapped ({ organisers: [...] } / { events: [...] }). */
export const asList = (x, key) => (Array.isArray(x) ? x : Array.isArray(x?.[key]) ? x[key] : []);
/** Stable, key-sorted JSON for comparing records regardless of key order. */
export function canon(x) {
  if (Array.isArray(x)) return `[${x.map(canon).join(',')}]`;
  if (x && typeof x === 'object') return `{${Object.keys(x).sort().map((k) => `${JSON.stringify(k)}:${canon(x[k])}`).join(',')}}`;
  return JSON.stringify(x);
}
/** Events compared as a set: order does not matter, content does. */
export const canonSet = (events) => (events || []).map(canon).sort().join('\n');
export const short = (x, n = 140) => {
  const s = typeof x === 'string' ? x : JSON.stringify(x);
  return s === undefined ? 'undefined' : s.length > n ? `${s.slice(0, n - 1)}…` : s;
};

/**
 * A Set that also answers like an array (`includes`, `indexOf`, `length`), for
 * parameters the plan names but does not type (seenSources, batchIds).
 */
export class IdSet extends Set {
  includes(x) { return this.has(x); }
  indexOf(x) { return this.has(x) ? 0 : -1; }
  get length() { return this.size; }
}

/** One case result. `expected` and `actual` are one-line strings (or values). */
export const result = (pass, expected, actual) => ({ pass: !!pass, expected, actual });

/* ---- sandboxes ---------------------------------------------------------- */

const CODE_DIRS = ['scripts', 'agent', join('web', 'build')];
/**
 * Where the code under test is copied from: the repo itself, unless
 * EVAL_CODE_ROOT names another tree with the same layout (used only to
 * validate the suite against a reference implementation).
 */
const CODE_ROOT = process.env.EVAL_CODE_ROOT ? resolve(process.env.EVAL_CODE_ROOT) : REPO;
let runRoot = null;
let seq = 0;
export let keepSandboxes = false;
export function configure({ keep = false } = {}) { keepSandboxes = keep; }

function root() {
  if (!runRoot) {
    const base = process.env.EVAL_SANDBOX_DIR || join(REPO, '.agentTempWork', 'evals', 'sandboxes');
    runRoot = join(base, `run-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`);
    mkdirSync(runRoot, { recursive: true });
  }
  return runRoot;
}
export function cleanup() {
  if (runRoot && !keepSandboxes) rmSync(runRoot, { recursive: true, force: true });
  return runRoot;
}

const skipJunk = (src) => !src.split(sep).includes('node_modules');

/**
 * A fresh sandbox mirroring the repo layout.
 *   files: { 'data/events.json': object|string, ... }  (objects are JSON-encoded)
 *   copyData: [relative paths under the repo to copy, e.g. 'data/events.json'] (live check only)
 */
export function sandbox(label, { files = {}, copyData = [], git = true } = {}) {
  const dir = join(root(), `${String(++seq).padStart(3, '0')}-${label.replace(/[^\w.-]+/g, '_')}`);
  mkdirSync(dir, { recursive: true });
  for (const rel of CODE_DIRS) {
    const src = join(CODE_ROOT, rel);
    if (existsSync(src)) cpSync(src, join(dir, rel), { recursive: true, filter: skipJunk });
  }
  for (const rel of copyData) {
    const src = join(REPO, rel);
    if (existsSync(src)) cpSync(src, join(dir, rel), { recursive: true, filter: (s) => skipJunk(s) && !s.includes(`${sep}.cache`) });
  }
  for (const d of ['data/feeds', 'data/review']) mkdirSync(join(dir, d), { recursive: true });
  const sb = {
    dir,
    path: (...p) => join(dir, ...p),
    exists: (rel) => existsSync(join(dir, rel)),
    read: (rel) => readFileSync(join(dir, rel), 'utf8'),
    readJson: (rel) => readJson(join(dir, rel)),
    write(rel, content) {
      const p = join(dir, rel);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n');
    },
    /** Run `node <script> ...args` with cwd = sandbox. Missing script -> NotImplemented. */
    run(script, args = [], { env = {}, timeout = 60_000 } = {}) {
      if (!existsSync(join(dir, script))) throw new NotImplemented(`CLI ${script}`);
      const r = spawnSync(process.execPath, [join(dir, script), ...args], {
        cwd: dir, encoding: 'utf8', timeout,
        env: { ...process.env, TODAY, ...env },
      });
      const out = `${r.stdout || ''}${r.stderr || ''}`;
      return { code: r.status, signal: r.signal, stdout: r.stdout || '', stderr: r.stderr || '', out, error: r.error };
    },
    git(args) {
      return execFileSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    },
  };
  for (const [rel, content] of Object.entries(files)) sb.write(rel, content);
  if (git) {
    // Its own repository, so a script's `git show` / `git rm` can never reach the real checkout.
    sb.git(['init', '-q']);
  }
  return sb;
}

/* ---- library imports, from the lib box ---------------------------------- */

let libBox = null;
function box() {
  if (!libBox) {
    libBox = sandbox('libbox', {
      git: false,
      files: {
        'data/events.json': fixture('events.json'),
        'data/feeds/organisers.json': fixture('organisers.json'),
        'data/feeds/word-lists.json': realWordListsText() ?? fixtureText('word-lists.json'),
      },
    });
  }
  return libBox;
}
export const libPath = (rel) => box().path(rel);

/** The real word lists, wherever Task 1 left them (new path first, old path as fallback). */
export function realWordListsPath() {
  for (const rel of ['data/feeds/word-lists.json', 'docs/relevance/word-lists.json']) {
    if (existsSync(join(REPO, rel))) return join(REPO, rel);
  }
  return null;
}
function realWordListsText() {
  const p = realWordListsPath();
  return p ? readFileSync(p, 'utf8') : null;
}

const modules = new Map();
/** Import a repo module (path relative to the repo root) from the lib box. */
export async function lib(rel) {
  if (modules.has(rel)) {
    const m = modules.get(rel);
    if (m instanceof Error) throw m;
    return m;
  }
  const p = libPath(rel);
  let m;
  if (!existsSync(p)) m = new NotImplemented(`module ${rel}`);
  else {
    try { m = await import(pathToFileURL(p).href); } catch (err) { m = new Error(`import of ${rel} failed: ${err.message}`); }
  }
  modules.set(rel, m);
  if (m instanceof Error) throw m;
  return m;
}
/** A named export of a repo module, or NotImplemented naming it. */
export async function fn(rel, name) {
  const m = await lib(rel);
  if (typeof m[name] !== 'function') throw new NotImplemented(`${name} (${rel})`);
  return m[name];
}
/** A named non-function export (constant), or NotImplemented. */
export async function constant(rel, name) {
  const m = await lib(rel);
  if (!(name in m)) throw new NotImplemented(`${name} (${rel})`);
  return m[name];
}

/**
 * Call slimDataset from web/build/eventsData.ts (TypeScript) in a child Node
 * with type stripping, since the suite itself runs as plain JS.
 */
export function slimDataset(rawJson) {
  const ts = libPath('web/build/eventsData.ts');
  if (!existsSync(ts)) throw new NotImplemented('slimDataset (web/build/eventsData.ts)');
  const code = `
    const m = await import(${JSON.stringify(pathToFileURL(ts).href)});
    if (typeof m.slimDataset !== 'function') { process.stdout.write('__MISSING__'); process.exit(0); }
    let raw = ''; for await (const c of process.stdin) raw += c;
    process.stdout.write(m.slimDataset(raw));`;
  const r = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', code],
    { input: rawJson, encoding: 'utf8', timeout: 30_000 });
  if (r.stdout === '__MISSING__') throw new NotImplemented('slimDataset (web/build/eventsData.ts)');
  if (r.status !== 0) throw new Error(`slimDataset child failed: ${short((r.stderr || '').trim(), 300)}`);
  return JSON.parse(r.stdout);
}
