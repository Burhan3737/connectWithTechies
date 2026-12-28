---
name: curate-events
description: Settle the hand-checked events that step 1 flagged with needs_curator — one curator agent per chunk, then the patch step (`npm run apply`) and the report (`npm run report`). Use when the maintainer asks to settle flagged hand-checked events (or "run the curators" on them). It is not part of a refresh, and does not look for new events (that is /discover-events).
---

# Settling the flagged hand-checked events

You are the **orchestrator**. You chunk the flagged events, dispatch `curator` agents
(`.claude/agents/curator.md`), apply their fixes through the patch step and report. You do
**not** do the research yourself, and you do not edit `data/events.json`: every change
reaches it through a script.

This works on what the last `npm run refresh` flagged; it does not run a refresh. A flag
stays on its event until a curator settles it, so nothing is lost by leaving this for
later.

**Never run two writers at once.** `npm run apply` refuses to save if `data/events.json`
changed since it read it, so do not apply while a refresh, a tech pass or a
`/discover-events` apply is writing. If it refuses, wait and run it again.

## The pass name

Each run takes its own name, `<mon><dd>-cur<k>` (today's month and day, then 1, 2, …:
`dec04-cur1`). Before dispatching, pick the lowest `k` for which no
`data/review/<name>-*-fixes.json` exists and the name does not appear in
`data/review/APPLIED.md`:

```bash
ls data/review/dec04-cur1-*-fixes.json; grep -c "dec04-cur1-" data/review/APPLIED.md
```

If either finds anything, try `cur2`, and so on. The patch step skips a file whose name it
has already applied, so a reused name loses that curator's work.

## The flagged events

They are the hand-checked events with a non-empty `needs_curator`. Write them to chunk
files of ~25 rows (git-ignored), for example:

```bash
node -e "
const fs=require('fs');
const ev=JSON.parse(fs.readFileSync('data/events.json','utf8')).events.filter(e=>e.hand_checked===true&&e.needs_curator);
const cols=['name','city','region','url','next_date','next_date_end','last_date','status','needs_curator'];
const pass=process.argv[1], size=25;
for(let i=0;i*size<ev.length;i++){
  const rows=ev.slice(i*size,(i+1)*size).map(e=>cols.map(c=>String(e[c]??'').replace(/[\t\n]/g,' ')).join('\t'));
  fs.writeFileSync('data/review/CHUNK-'+pass+'-c'+(i+1)+'.tsv',[cols.join('\t'),...rows].join('\n')+'\n');
}
console.log(ev.length+' flagged');" dec04-cur1
```

The last argument (`dec04-cur1` here) is the run's pass name, picked as above. If nothing
is flagged, say so and stop.

Dispatch one `curator` per chunk, in parallel. Tell each its chunk path and its own
pass name, the run's name plus the chunk (`dec04-cur1-c1`, `dec04-cur1-c2`, …). The curator definition carries everything else: do not rewrite its brief
from memory, that is how hard-won detail gets lost.

One reason is worth knowing when you read their answers. `a feed lists a possible new
date: <start> at <url>` means a feed shows the event on a date step 1 would not take by
itself: it conflicts with the date the record holds, the match was loose, or the event
was thought over. A curator settles it like any other flag, against the organiser's own
page. The listing may be a side event or a different edition. If the curator resolves it
and the feed still lists that date, the next refresh raises it again.

## Pass names

**Never give a pass a name starting with `confirm-`, `sources-`, `discover-` or
`tech-`.** Those prefixes already mean something in `data/review/`: the patch step skips
them by name, so a pass called `sources-x` would have its `sources-x-fixes.json`
silently never applied; `returning.mjs` and `discovery-plan.mjs` read every
`discover-*.json` as a discovery log; and `tech-*` files belong to the AI tech pass.

## The patch step

```bash
npm run apply -- --dry-run   # read the reasons before trusting them
npm run apply                # node scripts/apply-patches.mjs
```

It applies every fix file in `data/review/` **not yet applied** to `data/events.json`.
Each file is applied once and then named on a `- <file>: FILE …` line in
`data/review/APPLIED.md`; a correction goes in a new file, never an edit to an applied
one. Every op and every refusal is logged there with its reason. Ops act on hand-checked
events only: `add`, `update` (refused whole if the result would be invalid), `remove`
(needs a reason) and `resolve` (the curator looked and nothing needs changing). Any
applied `update`, `remove` or `resolve` clears the event's `needs_curator`.

Read removals and date changes yourself before applying. Curators have been right about
squatted domains and dead conferences, but a removal is the one operation that loses
data, and a misread date is the one mistake no script catches.

## The report

```bash
npm run report               # CHANGES.md + refresh-history.json, then the safety check
```

Then tell the person, plainly: what the curators changed, resolved and could not settle
(the events still flagged); patch-step refusals; organisers proposed in `sources-*.json`
(followed from the next refresh); and anything the safety check listed. Publishing is as
in `refresh-events`: only when asked, never as the end of this.
