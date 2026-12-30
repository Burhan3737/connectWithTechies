#!/usr/bin/env node
/**
 * The refresh scheduler: npm run schedules, or double-click scheduler/start.cmd.
 * On while this window is open. Design: docs/superpowers/specs/2026-12-23-refresh-scheduler-design.md
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { config } from './config.mjs';
import { createRunner } from './lib/runner.mjs';
import { createServer } from './lib/http.mjs';
import { openStore } from './lib/store.mjs';
import { notifier } from './lib/notify.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const url = `http://localhost:${config.port}`;
const openPage = () => {
  if (process.argv.includes('--no-open') || process.platform !== 'win32') return;
  spawn('cmd', ['/c', 'start', '', url], { windowsHide: true, stdio: 'ignore' }).on('error', () => {});
};

// The port is taken first: it is what stops two schedulers from running side by side.
let runner = null;
const server = createServer({ view: () => runner.view(), state: () => runner.state(), runs: () => runner.runs(), added: (c) => runner.added(c), act: (...a) => runner.act(...a) });
server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE') throw err;
  console.log(`Already on, or port ${config.port} is in use: ${url}`);
  openPage();
});
server.listen(config.port, '127.0.0.1', () => {
  const store = openStore(fileURLToPath(new URL('./state', import.meta.url)), createRunner.initial());
  runner = createRunner({ root, config, store, notify: notifier(url) });
  runner.recover();
  runner.tick();
  setInterval(() => runner.tick(), 60_000);
  console.log(`The scheduler is on: ${url}\nClose this window to turn it off.\n`);
  openPage();
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
    process.on(signal, () => { runner.shutdown(); process.exit(0); });
  }
});
