import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blockReasons, commitData, push, latestDeploy, commitMessage, strayState, strayFiles, publishedJson, lastPublished } from '../lib/publish.mjs';

const base = mkdtempSync(join(tmpdir(), 'scheduler-git-'));
test.after(() => rmSync(base, { recursive: true, force: true, maxRetries: 5 }));
const paths = ['data/events.json', 'data/review', 'data/not-there.json'];
let n = 0, root, remote;
const git = (cwd, ...a) => execFileSync('git', a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const put = (f, s) => writeFileSync(join(root, f), s);
const identity = (d) => { git(d, 'config', 'user.name', 'Tester'); git(d, 'config', 'user.email', 'tester@example.invalid'); };

beforeEach(() => {
  root = join(base, `repo${++n}`); remote = join(base, `remote${n}.git`);
  mkdirSync(join(root, 'data', 'review'), { recursive: true });
  git(base, 'init', '-q', '--bare', '-b', 'main', remote);
  git(root, 'init', '-q', '-b', 'main'); identity(root);
  put('data/events.json', '{"events":[1]}\n'); put('app.js', 'one\n'); put('data/other.json', 'a\n'); put('.gitignore', 'data/review/PASS-*.tsv\n');
  git(root, 'add', '.'); git(root, 'commit', '-qm', 'start');
  git(root, 'remote', 'add', 'origin', remote); git(root, 'push', '-q', '-u', 'origin', 'main');
});

test('only the publish list is committed and pushed', async () => {
  put('data/events.json', '{"events":[1,2]}\n'); put('data/review/dec26-c1-fixes.json', '[]\n'); put('data/review/PASS-x.tsv', 'x\n');
  put('app.js', 'unfinished\n'); put('notes.md', 'mine\n');
  assert.deepEqual(await blockReasons({ root }), []);
  const commit = await commitData({ root, paths, message: 'Refresh' });
  await push({ root });
  assert.equal(git(root, 'show', '--name-only', '--format=%s|%an', 'HEAD'), 'Refresh|Tester\n\ndata/events.json\ndata/review/dec26-c1-fixes.json');
  assert.equal(git(remote, 'rev-parse', 'main'), commit);
  assert.equal(git(root, 'status', '--porcelain'), 'M app.js\n?? notes.md');
  assert.deepEqual(await publishedJson(root, 'data/events.json'), { events: [1, 2] });
  assert.match(await lastPublished(root), /^\d{4}-/);
});

test('nothing new to commit is not an error', async () => {
  assert.equal(await commitData({ root, paths, message: 'Refresh' }), null);
});

test('something staged, another branch, unpushed and newer commits each block', async () => {
  put('app.js', 'two\n'); git(root, 'add', 'app.js');
  assert.match((await blockReasons({ root })).join(), /staged/);
  git(root, 'commit', '-qm', 'mine');
  assert.match((await blockReasons({ root })).join(), /1 other commit/);
  git(root, 'push', '-q');
  assert.deepEqual(await blockReasons({ root }), []);
  const clone = join(base, `clone${n}`);
  git(base, 'clone', '-q', remote, clone); identity(clone);
  git(clone, 'commit', '-q', '--allow-empty', '-m', 'elsewhere'); git(clone, 'push', '-q');
  assert.match((await blockReasons({ root })).join(), /newer/);
  git(root, 'pull', '-q'); git(root, 'switch', '-qc', 'idea');
  assert.match((await blockReasons({ root })).join(), /idea/);
});

test('after a failed push, the retry pushes the same commit', async () => {
  put('data/events.json', '{"events":[3]}\n');
  const commit = await commitData({ root, paths, message: 'Refresh' });
  renameSync(remote, `${remote}.away`);
  await assert.rejects(push({ root }));
  assert.match((await blockReasons({ root, own: [commit] })).join(), /could not be reached/);
  renameSync(`${remote}.away`, remote);
  assert.deepEqual(await blockReasons({ root, own: [commit] }), []);
  await push({ root });
  assert.equal(git(remote, 'rev-parse', 'main'), commit);
});

test('a data file outside the list that changes during the run is found', async () => {
  put('data/other.json', 'already edited\n');
  const before = await strayState({ root, paths });
  put('data/events.json', 'x'); put('data/review/a.json', 'x'); put('app.js', 'x');
  assert.deepEqual(strayFiles(before, await strayState({ root, paths })), []);
  put('data/other.json', 'edited again\n'); put('data/new list.json', 'x\n');
  assert.deepEqual(strayFiles(before, await strayState({ root, paths })).sort(), ['data/new list.json', 'data/other.json']);
});

test('the deploy to follow is the newest one that holds the commit', async () => {
  const run = (databaseId, headSha, o = {}) => ({ databaseId, headSha, event: 'push', attempt: 1, status: 'completed', conclusion: 'success', ...o });
  const at = (list) => latestDeploy({ commit: 'mine', gh: async () => JSON.stringify(list) });
  assert.equal(await at([]), null);
  assert.equal(await at([run(1, 'older')]), null);                            // an earlier success says nothing about this commit
  assert.equal((await at([run(2, 'mine', { conclusion: 'failure' }), run(1, 'older')])).databaseId, 2);
  // A newer push cancels this one's deploy and carries its data.
  assert.equal((await at([run(3, 'newer', { status: 'queued' }), run(2, 'mine', { conclusion: 'cancelled' })])).databaseId, 3);
  // A pull request from a branch that is also called main deploys nothing.
  assert.equal((await at([run(4, 'fork', { event: 'pull_request' }), run(2, 'mine')])).databaseId, 2);
});

test('the commit message follows the usual style', () => {
  assert.equal(commitMessage(new Date(2026, 11, 6)), 'Refresh event data, Dec 6 cycle');
});
