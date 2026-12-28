import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../lib/store.mjs';
import { addMissed } from '../lib/missed.mjs';
import { killLeftover, startCommand } from '../lib/proc.mjs';

const dir = mkdtempSync(join(tmpdir(), 'scheduler-io-'));
test.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
const node = `"${process.execPath}"`;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const until = async (f, ms = 8000) => { const end = Date.now() + ms; while (!f() && Date.now() < end) await new Promise((r) => setTimeout(r, 50)); return f(); };

test('state survives a restart, and a damaged file is kept aside', () => {
  const d = join(dir, 'state');
  const s = openStore(d, () => ({ n: 0 }));
  s.data.n = 7; s.save();
  assert.equal(openStore(d, () => ({ n: 0 })).data.n, 7);
  writeFileSync(join(d, 'state.json'), '{"n": 7');
  assert.equal(openStore(d, () => ({ n: 0 })).data.n, 0);
  assert.ok(readdirSync(d).some((f) => f.startsWith('state.json.damaged-')));
});

test('a missed event is one clean open row, once', () => {
  const f = join(dir, 'REPORTED.tsv');
  writeFileSync(f, 'reported_on\twhat\turl\tnote\tstatus\toutcome\n2026-10-25\tOld\thttps://old.org/x\t\tadded\tdone');
  assert.equal(addMissed(f, ' https://lu.ma/a?b=1\t2 ', '2026-12-26'), 'added');
  assert.equal(addMissed(f, 'https://lu.ma/a?b=12', '2026-12-26'), 'exists');
  assert.equal(addMissed(f, 'https://old.org/x', '2026-12-26'), 'added');           // settled before, reported again
  for (const bad of ['', 'lu.ma/a', 'javascript:alert(1)', 'file:///c:/x', null, 'https://']) assert.equal(addMissed(f, bad, '2026-12-26'), 'invalid');
  const rows = readFileSync(f, 'utf8').replace(/\n$/, '').split('\n');
  assert.equal(rows.length, 4);
  assert.equal(rows[2], '2026-12-26\tlu.ma/a\thttps://lu.ma/a?b=12\t\topen\t');
  assert.ok(rows.every((r) => r.split('\t').length === 6));
});

test('a command reports its exit code, writes its log and takes input', async () => {
  const log = join(dir, 'a.log'); const lines = [];
  const script = join(dir, 'echo.mjs');
  writeFileSync(script, 'let s="";for await(const c of process.stdin)s+=c;console.log("got "+s+" "+process.env.EXTRA);process.exit(3)');
  const p = startCommand(`${node} "${script}"`, { cwd: dir, input: 'hello', env: { EXTRA: 'yes' }, logFile: log, limitMs: 20000, onLine: (l) => lines.push(l) });
  assert.deepEqual(await p.done, { code: 3, timedOut: false, stopped: false });
  assert.deepEqual(lines, ['got hello yes']);
  assert.match(readFileSync(log, 'utf8'), /got hello yes/);
});

const family = (name) => {
  const f = join(dir, `${name}.mjs`), pidFile = join(dir, `${name}.pid`);
  writeFileSync(f, `import{spawn}from'node:child_process';import{writeFileSync}from'node:fs';const c=spawn(process.execPath,['-e','setInterval(()=>{},1000)']);writeFileSync(${JSON.stringify(pidFile)},String(c.pid));setInterval(()=>{},1000)`);
  return { cmd: `${node} "${f}"`, pid: () => existsSync(pidFile) && Number(readFileSync(pidFile, 'utf8')) };
};

test('stop ends the command and what it started', async () => {
  const f = family('stop');
  const p = startCommand(f.cmd, { cwd: dir, logFile: join(dir, 'b.log'), limitMs: 30000 });
  assert.ok(await until(() => f.pid()));
  p.stop();
  assert.equal((await p.done).stopped, true);
  assert.ok(await until(() => !alive(f.pid())));
});

test('a time limit ends it too', async () => {
  const f = family('limit');
  const r = await startCommand(f.cmd, { cwd: dir, logFile: join(dir, 'c.log'), limitMs: 1500 }).done;
  assert.equal(r.timedOut, true);
  assert.ok(await until(() => !alive(f.pid())));
});

test('a command is over soon after it exits, even if something it left behind holds its output', async () => {
  const f = join(dir, 'leaves.mjs');
  writeFileSync(f, `import{spawn}from'node:child_process';import{writeFileSync}from'node:fs';const c=spawn(process.execPath,['-e','setTimeout(()=>{},15000)'],{detached:true,stdio:'inherit'});writeFileSync('leaves.pid',String(c.pid));c.unref();process.exit(0)`);
  const t = Date.now();
  const r = await startCommand(`${node} "${f}"`, { cwd: dir, logFile: join(dir, 'd.log'), limitMs: 60000 }).done;
  const took = Date.now() - t, left = Number(readFileSync(join(dir, 'leaves.pid'), 'utf8'));
  assert.equal(alive(left), true);                              // it really was still holding on
  process.kill(left);
  assert.equal(r.code, 0);
  assert.ok(took < 11000, `took ${took}`);
});

test('a leftover is ended only when it started at the recorded moment', { skip: process.platform !== 'win32' }, async () => {
  const p = startCommand(family('left').cmd, { cwd: dir, logFile: join(dir, 'e.log'), limitMs: 60000 });
  assert.equal(killLeftover({ pid: p.pid, startedAt: new Date(Date.now() - 3600e3).toISOString() }), false);
  assert.equal(alive(p.pid), true);
  assert.equal(killLeftover({ pid: p.pid, startedAt: p.startedAt }), true);
  await p.done;
  assert.equal(killLeftover({}), false);
});
