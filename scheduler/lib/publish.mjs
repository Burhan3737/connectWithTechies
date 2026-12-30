/**
 * Git and GitHub. A push to main updates the live site, so this commits only the publish
 * list, as the configured git user, and refuses when a push would carry anything else.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const run = (file, args, cwd) => new Promise((resolve, reject) => {
  execFile(file, args, { cwd, encoding: 'utf8', windowsHide: true, maxBuffer: 1024 ** 3, timeout: 5 * 60_000,
    // Nobody is there to answer a sign-in window: fail instead of waiting for one.
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' } },
  (err, stdout, stderr) => (err ? reject(Object.assign(err, { stderr })) : resolve(stdout)));
});
export const git = (root, ...args) => run('git', args, root);
export const ghIn = (root) => (args) => run('gh', args, root);

/** Why a push now would be wrong; none when it is fine. own: the scheduler's commits not pushed yet. */
export async function blockReasons({ root, own = [] }) {
  const branch = (await git(root, 'branch', '--show-current')).trim();
  if (branch !== 'main') return [`The project is on branch ${branch || '(none)'}, not main.`];
  const out = [];
  if ((await git(root, 'diff', '--cached', '--name-only')).trim()) out.push('Other changes are staged in Git. Commit or unstage them first.');
  try { await git(root, 'fetch', '-q', 'origin', 'main'); }
  catch { return [...out, 'GitHub could not be reached.']; }
  const list = async (range) => (await git(root, 'rev-list', range)).split('\n').filter(Boolean);
  const newer = await list('HEAD..origin/main'), mine = (await list('origin/main..HEAD')).filter((c) => !own.includes(c));
  if (newer.length) out.push(`GitHub has ${newer.length} newer commit(s). Pull them first.`);
  if (mine.length) out.push(`${mine.length} other commit(s) are not pushed yet. Push them first.`);
  return out;
}

/** Commits the publish list. Returns the commit, or null when nothing in it changed. */
export async function commitData({ root, paths, message }) {
  const there = paths.filter((p) => existsSync(join(root, p)));
  await git(root, 'add', '--', ...there);
  try {
    if (!(await git(root, 'diff', '--cached', '--name-only')).trim()) return null;
    await git(root, 'commit', '-q', '-m', message);
  } catch (err) {
    await git(root, 'reset', '-q', '--', ...there);
    throw err;
  }
  return (await git(root, 'rev-parse', 'HEAD')).trim();
}

export const push = ({ root }) => git(root, 'push', '-q', 'origin', 'main');

/** Waits for the commit's deploy. ok is false when it failed or never showed up in time. */
export async function watchDeploy({ commit, gh, limitMs, everyMs = 20_000 }) {
  const end = Date.now() + limitMs;
  let id = null;
  do {
    await new Promise((r) => setTimeout(r, everyMs));
    try {
      const [d] = JSON.parse(await gh(['run', 'list', '--workflow', 'deploy.yml', '--commit', commit, '--limit', '1', '--json', 'databaseId,status,conclusion']));
      if (d) id = d.databaseId;
      if (d?.status === 'completed') return { ok: d.conclusion === 'success', id };
    } catch { /* a dropped connection: ask again */ }
  } while (Date.now() < end);
  return { ok: false, id };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const commitMessage = (date) => `Refresh event data, ${MONTHS[date.getMonth()]} ${date.getDate()} cycle`;

/** Uncommitted files in data/ that a publish would leave behind: { path: hash }. */
export async function strayState({ root, paths }) {
  const listed = (f) => paths.some((p) => f === p || f.startsWith(`${p}/`));
  const names = [
    ...(await git(root, 'diff', 'HEAD', '--name-only', '-z', '--', 'data')).split('\0'),
    ...(await git(root, 'ls-files', '--others', '--exclude-standard', '-z', '--', 'data')).split('\0'),
  ].filter((f) => f && !listed(f));
  return Object.fromEntries(names.map((f) => [f, existsSync(join(root, f)) ? createHash('sha1').update(readFileSync(join(root, f))).digest('hex') : 'deleted']));
}
export const strayFiles = (before, after) => Object.keys(after).filter((f) => after[f] !== before[f]);

/** A data file as last published: what GitHub has, not a commit still waiting to be pushed. */
export const publishedJson = async (root, path) => JSON.parse(await git(root, 'show', `origin/main:${path}`));

export async function lastPublished(root) {
  try { return (await git(root, 'log', '-1', '--format=%cI', 'origin/main', '--', 'data/events.json')).trim(); }
  catch { return ''; }
}
