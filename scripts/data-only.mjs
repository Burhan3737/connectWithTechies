#!/usr/bin/env node
/**
 * Whether a push changed only event data, for .github/workflows/deploy.yml. The browser tests
 * check the site's code, so a refresh skips them: new events cannot break code, only a test
 * that assumed something about the events.
 *
 * Compared with the last push that passed, not the one before: code that failed its tests, or
 * whose deploy a newer push cancelled, must not go live with the next refresh.
 * Anything it cannot tell means: run the tests.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { config } from '../scheduler/config.mjs';

/** Only what a refresh publishes. Hand-kept data the site is built from is not in that list. */
export const dataOnly = (files) => files.length > 0
  && files.every((f) => config.publishPaths.some((p) => f === p || (!/\.\w+$/.test(p) && f.startsWith(`${p}/`))));

const tool = (name) => (...args) => execFileSync(name, args, { encoding: 'utf8', maxBuffer: 1024 ** 3 }).trim();

export function sinceTested({ gh = tool('gh'), git = tool('git'), repo = process.env.GITHUB_REPOSITORY } = {}) {
  try {
    const base = gh('api', `repos/${repo}/actions/workflows/deploy.yml/runs?branch=main&status=success&per_page=1`, '--jq', '.workflow_runs[0].head_sha // ""');
    if (!/^[0-9a-f]{40}$/.test(base)) return false;
    // Fetched only when missing, as on GitHub: --depth would make a full clone shallow.
    try { git('cat-file', '-e', base); } catch { git('fetch', '-q', '--depth=1', 'origin', base); }
    return dataOnly(git('diff', '--name-only', '--no-renames', '-z', base, 'HEAD').split('\0').filter(Boolean));
  } catch (err) {
    console.error(`Could not compare with the last push that passed: ${err.message}`);
    return false;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`data_only=${sinceTested()}`);
