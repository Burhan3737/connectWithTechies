# Refresh scheduler: design

Date: 2026-12-23, updated 2026-12-27 for the simpler refresh workflow. Status: page design approved by the maintainer on
2026-12-26 (mockup: `design-lab/scheduler/simple.html`, local only).

## Why

The refresh cycle is run by hand, about twice a week: a long script part (step 1), then
an agentic pass (tech judges, report). Curators are not part of it: the maintainer runs
`/curate-events` and `/discover-events` by hand. The maintainer wants it to
run on a schedule, managed from one place they start themselves. The page must stay
**simple**: a fuller first design was rejected as too much text and too much to look at.

## What it is

A small local server, started with `npm run schedules` or by double-clicking
`scheduler/start.cmd`. It opens a page at `http://localhost:4400`. While its window is
open the scheduler is on; closing it turns it off.

The page is one narrow column:

- **Status:** one headline, one line, one main button.
- **Schedules:** each has any number of days and times ("Mon, Wed and Fri, 9 am and 5 pm"),
  with Change and On/Off; Add a schedule. Every chosen time applies to every chosen day; a
  different time on some days is a second schedule.
- **Publish without asking me:** On/Off, starts off.
- **Missed an event? Paste its link:** adds an `open` row to `data/review/REPORTED.tsv`,
  which `/discover-events` works through when the maintainer runs it. The page says so.
- **Last published:** one line.
- **Past runs** (added 2026-12-29): one closed line. Open, it lists every run, newest first, with
  how many events it added or how it ended. A run opens to a short summary and a link that
  shows every added event.

## Past runs

No AI and no tokens: `scheduler/lib/runs.mjs` compares the event data in a cycle's commit with
the commit before it. "Added" is a coming event the site did not show before. The file is
large, so each commit is compared once, when the list is first opened, and kept in
`scheduler/state/added/`. How a run ended is kept in `state.json` when the next run starts.

Cycles published by hand are found by their commit message ("Refresh event data, Dec 26
cycle"). Those from before December 2026 are listed without a count: the data was kept
differently then.

Approaches considered: numbers only; numbers with a few highlights, dropped because the event
types are too loose to pick good ones; a full breakdown by kind and city, more than was asked
for. The maintainer chose numbers with a link to the full list.

## Approaches considered

- **A. A page that controls Windows Task Scheduler.** Runs happen with the page closed,
  but the schedule lives in two places and there is more to build.
- **B. The server does the timing, with catch-up. Chosen by the maintainer.** One simple
  place; closing the server turns everything off. Catch-up on start removes the main
  drawback, silently lost runs.
- **C. A Claude cloud schedule.** Works with the PC off, but needs wider network access
  and agent files without Windows paths, and event sites may block it (untested).

## Timing and catch-up

One rule, checked at start and every minute, so it also covers a PC that was asleep.

- A schedule is due when its latest scheduled time has passed and has not been handled.
- However many are due, **one run** starts, straight away, and all of them are handled.
- A new, edited or re-enabled schedule counts from that moment, never from the past.
- One run at a time. A time that falls during a run counts as handled by that run. So does
  one within 12 hours after a run finished its checks, if that run was started by hand or
  more than an hour late. After a run that started on time, the next chosen time runs too.
- There is one kind of run: every run reads every source.

## A run

1. **Script part:** `npm run refresh`. No Claude tokens. Limit 5 hours. When it refuses to
   save because the data files changed under it (exit 3), it is run once more.
2. **Agentic pass:** `claude -p` in this repo, told that step 1 is done and to follow the
   `refresh-events` skill from "read the run's health" to the report, then stop, and
   to start no curators. Limit 90 minutes: on Dec 20, 16 judge batches took about 2 minutes,
   and the first pass after the change is about 17.
   - `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS` is raised to that limit: the default stops
     background agents after 10 minutes, and the Dec 20 pass took about 20.
   - Auto mode, as when the cycle is run by hand, with nothing left to prompt. `git commit`
     and `git push` are denied. It can run scripts, so this guards against mistakes; it is
     not a sealed box.
3. **Checks:** `npm run report`, `npm test`, then the rules below.

A Windows notification says when a run ends or needs the maintainer.

## What needs the maintainer

Always one message and at most two buttons, in the same orange box.

| Headline | When | Buttons |
|---|---|---|
| Ready to publish | run is clean, automatic publishing is off | Publish |
| Looks incomplete | a "look" rule below | Run again, Review anyway |
| Can't publish yet | a "block" rule below | Check again |
| Run failed | the script part or agentic pass failed or ran out of time | Try again |
| Run was cut off | the PC or server stopped during the agentic pass or checks | Continue |
| Claude is signed out / limit reached | the agentic pass could not run | Continue |
| Site did not update | the push failed, or GitHub reported a failed deploy or did not finish one in a day | Try again (and Run now, for a deploy) |

**Ready to publish** lists every hand-checked event that was removed, or whose coming date
changed, with old and new date, the source link, and **Undo**. A misread date is the one
mistake no script catches. Undone changes are put back through the patch step as a normal
logged fix before publishing.

**Look rules** (publishing is still possible after Review anyway):

- the health section says a source fell more than 30%;
- a tech-judge batch has no decisions, or a fix file was not applied;
- more than 5 hand-checked events were removed (the last four cycles had 0 to 2);
- shown events dropped more than 10% from the published version;
- a file in `data/` outside the publish list changed during the run (it may need publishing).

Failed sources alone do not hold a run: each of the last eight runs had 3 to 7.

**Block rules** (publishing is refused): tests or the safety check failed; the repo is not
on `main`, is behind GitHub, has other unpushed commits, or has something else staged.

## Publishing

Only the server publishes, never the agents. Turning on **Publish without asking me** is
the maintainer's standing permission to commit and push runs to `main`, which updates the
live site, when no look or block rule applies.

It commits only the publish list (`data/events.json`, `data/feeds/organisers.json`,
`data/feeds/run-history.json`, `data/review/`), with the existing git identity and the
usual message ("Refresh event data, Dec 26 cycle"), no assistant attribution. Other
uncommitted work is left alone.

The run ends with the push. The deploy is then looked at once a minute, apart from any run,
so a slow GitHub neither holds up nor skips the next one. Until it is done the page says
**Waiting for GitHub**, which needs nothing from the maintainer. It follows the newest deploy
on `main` that holds the commit, so a later push, or a fix made on GitHub, clears a warning.

A run that is never published is not a dead end: the next run builds on it, and the
checks always compare with the last published version.

## Stopping and interruptions

- **Stop**, or closing the server, stops the run and everything it started.
- Cut off in the script part: runs again by itself on the next start, once.
- Cut off later: waits with **Continue**. Fixes and decisions are never applied twice.
- Stopped with the button: not retried.

## Where it lives

- `scheduler/` in this repo, committed, plain Node, no new packages, not part of the site.
- `scheduler/state/` (schedules, history, logs) is git-ignored: the repo is public.
- The server listens on this PC only and refuses requests from other websites.

## When the workflow changes

It runs the npm commands and the skill as they are at that moment, uncommitted edits
included. `scheduler/config.mjs` holds the little it must know: command names, the skill
name, publish list, limits and rules. The skill carries a short note pointing to it. A run
does not start if a command or the skill is missing.

## Not included

Running with the PC off or the server closed; starting at login; changes to the refresh cycle itself.

## How we know it works

- Automated tests for timing, rules, messages, undo and publishing, with a fake clock, fake
  commands and a throwaway git repository.
- One real run with automatic publishing off, started by the maintainer.

## Status and what is left (2026-12-27)

Built, tested with stand-ins, and brought in line with
`docs/superpowers/plans/2026-12-26-refresh-flow-simplification.md`. Not committed, and never
run on the real cycle. Next: commit the workflow changes, then one real run with automatic
publishing off.

Known and left for later, both rare: if the scheduler's own commit is rebased and pushed by
hand, Try again watches the old commit; if the window closes in the instant after a commit
is made, that commit has to be pushed by hand.
