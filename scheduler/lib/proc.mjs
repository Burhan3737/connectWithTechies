/** Runs one command with a log, a time limit, and a stop that also ends everything it started. */
import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { createInterface } from 'node:readline';

const WINDOWS = process.platform === 'win32';
const GRACE_MS = 5000;

export function killTree(pid) {
  if (WINDOWS) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  else try { process.kill(-pid, 'SIGKILL'); } catch { /* already gone */ }
}

/**
 * Ends a command left behind by a scheduler that crashed. A process id gets reused, so it
 * is only ended when it also started at the moment we recorded.
 */
export function killLeftover({ pid, startedAt } = {}) {
  if (!WINDOWS || !Number.isInteger(pid)) return false;
  const r = spawnSync('powershell', ['-NoProfile', '-Command',
    `(Get-Process -Id ${pid} -ErrorAction Stop).StartTime.ToUniversalTime().ToString('o')`], { encoding: 'utf8', windowsHide: true, timeout: 15000 });
  if (r.status !== 0 || Math.abs(Date.parse(r.stdout.trim()) - Date.parse(startedAt)) > 5000) return false;
  killTree(pid);
  return true;
}

/** command: a fixed string from this folder's own code, never anything typed on the page. */
export function startCommand(command, { cwd, env = {}, input = '', logFile, limitMs, onLine = () => {} }) {
  const log = createWriteStream(logFile, { flags: 'a' });
  log.write(`\n=== ${new Date().toISOString()} ${command}\n`);
  const child = spawn(command, { cwd, shell: true, windowsHide: true, detached: !WINDOWS, env: { ...process.env, ...env } });
  let timedOut = false, stopped = false;
  const timer = setTimeout(() => { timedOut = true; killTree(child.pid); }, limitMs);
  for (const s of [child.stdout, child.stderr]) {
    s.pipe(log, { end: false });
    createInterface({ input: s }).on('line', onLine);
  }
  child.stdin.on('error', () => { /* it exited without reading its input */ });
  child.stdin.end(input);
  const done = new Promise((resolve) => {
    let over = false;
    const finish = (code) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      for (const s of [child.stdout, child.stderr]) { s.unpipe(log); s.destroy(); }
      log.end(() => resolve({ code, timedOut, stopped }));
    };
    child.on('error', () => finish(-1));
    child.on('close', finish);
    // Something it left behind can hold its output open for ever: do not wait for that.
    child.on('exit', (code) => setTimeout(() => finish(code), GRACE_MS));
  });
  return { pid: child.pid, startedAt: new Date().toISOString(), done, stop() { stopped = true; killTree(child.pid); } };
}
