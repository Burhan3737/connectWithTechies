import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from '../lib/http.mjs';

const acts = [];
const runner = {
  view: () => ({ title: 'All good', text: '', warn: false, buttons: [], changes: [] }),
  state: () => ({ schedules: [{ id: 'a', days: [3], times: ['22:00'], on: true, handledAt: 'secret' }], autoPublish: false, lastPublished: '2026-12-23T23:41:00-05:00', run: { child: { pid: 1 } } }),
  runs: async () => ({ pending: false, rows: [{ id: 'r', label: '1 added' }] }),
  added: async (c) => (c === 'a'.repeat(40) ? [{ name: 'New' }] : null),
  act: async (a, b) => { acts.push([a, b]); return { ok: true, message: '' }; },
};
const server = createServer(runner);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port, self = `http://localhost:${port}`;
test.after(() => server.close());

const ask = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const q = http.request({ host: '127.0.0.1', port, path, method, headers: { host: `localhost:${port}`, ...headers } }, (res) => {
    let s = ''; res.on('data', (c) => { s += c; }); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: s }));
  });
  q.on('error', reject); q.end(body);
});
const post = (headers, body = '{"action":"publish"}') => ask('/api/act', { method: 'POST', headers: { origin: self, 'content-type': 'application/json', ...headers }, body });

test('the page, its fonts and the state are served', async () => {
  const page = await ask('/');
  assert.equal(page.status, 200);
  assert.equal(page.headers['x-frame-options'], 'DENY');
  assert.match(page.body, /<title>/);
  for (const f of page.body.match(/\/fonts\/[\w-]+\.woff2/g)) assert.equal((await ask(f)).status, 200, f);
  const s = JSON.parse((await ask('/api/state')).body);
  assert.deepEqual(s.schedules, [{ id: 'a', days: [3], times: ['22:00'], on: true }]);
  assert.match(s.last, /^Last published \w+, Dec 2\d\.$/);
  assert.ok(!('run' in s));
  assert.equal((await ask('/../package.json')).status, 404);
  assert.equal((await ask('/fonts/..%2fpackage.json')).status, 404);
});

test('only this page may act', async () => {
  assert.equal((await post({ origin: 'https://evil.example' })).status, 403);
  assert.equal((await post({ origin: 'null' })).status, 403);
  assert.equal((await ask('/api/act', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 403);
  assert.equal((await post({ host: `evil.example:${port}` })).status, 403);
  assert.equal((await ask('/api/state', { headers: { host: 'evil.example' } })).status, 403);
  assert.equal((await post({ 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post({}, 'nonsense')).status, 400);
  assert.equal((await post({}, 'null')).status, 400);
  assert.equal((await post({}, `{"action":"${'x'.repeat(20000)}"}`)).status, 413);
  assert.deepEqual(acts, []);
  assert.equal((await post({}, '{"action":"undo","key":"k"}')).status, 200);
  assert.deepEqual(acts, [['undo', { action: 'undo', key: 'k' }]]);
});

test('past runs are served, and the added events of one', async () => {
  assert.equal(JSON.parse((await ask('/api/runs')).body).rows[0].label, '1 added');
  assert.deepEqual(JSON.parse((await ask(`/api/runs/${'a'.repeat(40)}`)).body), [{ name: 'New' }]);
  assert.equal((await ask(`/api/runs/${'b'.repeat(40)}`)).status, 404);
  assert.equal((await ask('/api/runs/..%2fstate')).status, 404);
  assert.equal((await ask('/api/runs', { headers: { host: 'evil.example' } })).status, 403);
});
