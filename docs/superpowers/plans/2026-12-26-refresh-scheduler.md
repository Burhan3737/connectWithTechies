# Refresh Scheduler Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local page that runs the refresh cycle on a schedule, catches up missed runs, and publishes when the maintainer says so.

**Architecture:** A plain Node HTTP server holds the clock and one run at a time. Decisions (timing, rules, page message) are pure functions; processes, git and files sit behind small modules that tests replace with fakes.

**Tech Stack:** Node 22, `node:test`, no new packages. Page: one HTML file.

**Spec:** `docs/superpowers/specs/2026-12-23-refresh-scheduler-design.md`

## Global Constraints

- No new npm packages. Windows 11 first; tests must not depend on the network.
- **No commits or pushes during the build**: the maintainer commits when they ask to.
- Tests never run the real refresh, `claude`, or git in this repository.
- The page stays simple: one headline, one line, at most two buttons.
- Listens on `127.0.0.1` only, port 4400.

## Review Focus

- PC asleep across several scheduled times: one run, not several (Task 1).
- Clock change (DST) between two times: still runs once at the local time (Task 1).
- The maintainer has unrelated uncommitted or staged work when publishing: never committed (Task 4).
- Push fails after the commit was made: Try again pushes that commit, no second one (Task 4).
- Another website posts to `localhost:4400`: refused (Task 5).

---

### Task 1: Timing

**Files:** Create `scheduler/lib/schedule.mjs`; test `scheduler/tests/schedule.test.mjs`

**Produces:** `latestTime(schedule, now: Date) -> Date`, `nextTime(schedule, now) -> Date`, `dueSchedules(schedules, now) -> schedule[]`, `coveredBy(run, time, hours) -> boolean`, `isDiscoveryDue(runHistory, now, everyDays) -> boolean`. A schedule is `{ id, day: 0-6, time: 'HH:MM', on, handledAt: ISO }`.

- [ ] Tests: two missed weeks are due once; `handledAt` after the time is not due; off is not due; a new schedule is not due for a past time; next time across DST keeps the local hour; covered within 12 hours; discovery due at 6 days, not at 4, due with no history.
- [ ] Run `node --test scheduler/tests/schedule.test.mjs`: fails, then implement, then passes.

### Task 2: Changes, rules and undo

**Files:** Create `scheduler/config.mjs`, `scheduler/lib/checks.mjs`; test `scheduler/tests/checks.test.mjs`

**Consumes:** `diffEvents` from `scripts/lib/changes.mjs`, `keyOf` from `scripts/lib/events-file.mjs`, `applyOps` from `scripts/lib/patch.mjs`, `FIELDS` from `scripts/lib/record.mjs`.

**Produces:** `handChanges(before, after, today) -> [{ key, name, city, kind: 'moved'|'removed', from, to, url, old }]`, `undoOps(changes, keys) -> op[]`, `lookReasons({ health, removedHand, shownBefore, shownAfter, unjudged, unapplied, strayFiles }, rules) -> string[]`.

- [ ] Tests: a moved date, a changed end date, a coming date cleared, and a removal are listed; a passed date rolling over is not; `undoOps` fed through `applyOps` restores the old date and the removed record; "bevy fell from 234 to 153" gives a reason while "5 source(s) failed" does not; 6 removals and an 11% drop give reasons, 5 and 9% do not.
- [ ] Fail, implement, pass.

### Task 3: State, processes and the page message

**Files:** Create `scheduler/lib/store.mjs`, `scheduler/lib/proc.mjs`, `scheduler/lib/view.mjs`, `scheduler/lib/missed.mjs`; tests `scheduler/tests/view.test.mjs`, `scheduler/tests/io.test.mjs`

**Produces:** `openStore(dir) -> { data, save() }` (atomic write; a damaged file is kept aside, never overwritten); `startCommand(cmd, { args, cwd, env, input, logFile, limitMs, onLine }) -> { pid, done: Promise<{ code, timedOut, stopped }>, stop() }`; `viewOf(state, now) -> { title, text, warn, buttons: [{ label, action }], changes }`; `addMissed(file, url, today) -> 'added'|'exists'|'invalid'`.

- [ ] Tests: every headline in the spec's table with its exact buttons; stop ends a child and its grandchild; a time limit reports `timedOut`; `addMissed` keeps six columns, refuses non-http links and tabs/newlines, and does not add an open link twice.
- [ ] Fail, implement, pass.

### Task 4: Publishing

**Files:** Create `scheduler/lib/publish.mjs`; test `scheduler/tests/publish.test.mjs`

**Produces:** `blockReasons({ root, paths, commit }) -> string[]`, `commitAndPush({ root, paths, message, commit }) -> { commit }`, `watchDeploy({ root, commit, gh }) -> { ok, runId }`, `commitMessage(date, discover) -> string`.

- [ ] Tests on a throwaway repository with a bare remote: only listed paths are committed; an unrelated edit stays uncommitted; something else staged, another branch, an unpushed commit and being behind each block; after a failed push a retry pushes the same commit; nothing to commit is reported, not an error.
- [ ] Fail, implement, pass.

### Task 5: The run and the server

**Files:** Create `scheduler/lib/runner.mjs`, `scheduler/lib/notify.mjs`, `scheduler/server.mjs`, `scheduler/page.html`, `scheduler/start.cmd`; modify `package.json` (`schedules`, `test:schedules`), `.gitignore` (`scheduler/state/`), `.claude/skills/refresh-events/SKILL.md` (note); test `scheduler/tests/runner.test.mjs`, `scheduler/tests/server.test.mjs`

**Consumes:** everything above.

**Produces:** `createRunner({ root, config, store, now, notify, deps })` with `tick()`, `start(reason)`, `act(action, body)`, `recover()`, `shutdown()`; `createServer(runner, { port })`.

- [ ] Tests with fake commands: clean run ends Ready to publish; with automatic publishing on it publishes; a look reason stops automatic publishing; script failure, agent failure, signed out and usage limit give their headline; Continue skips the script part; recovery after a cut-off in each phase; one catch-up for several missed times; a missing npm command stops the run before it starts.
- [ ] Server tests: a foreign `Origin` or `Host` is refused; a non-JSON post is refused; schedules can be added, changed, switched and deleted; bad days and times are refused.
- [ ] Fail, implement, pass.
- [ ] In a browser, against a throwaway repository: set a schedule, run, stop, undo a change, publish, add a missed event, at 1280px and 390px.
- [ ] Run `npm run test:schedules`, `npm run typecheck` and `npm test`: all pass.
