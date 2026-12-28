/**
 * Is this run's output fit to publish? Warnings for the person (or agent)
 * running the refresh, judged against earlier runs.
 *
 * data/feeds/last-run.json is overwritten every run and not tracked, so on
 * its own it cannot say what changed. Each run is therefore also appended to
 * data/feeds/run-history.json (tracked), and checked against it here.
 */

/** A source this far below the last comparable run was probably read only in part. */
const DROP = 0.3;
/** Below this many events a source's count moves too much to judge. */
const MIN_COUNT = 50;

/** The part of a run report worth keeping. */
export function runEntry(report) {
  // `discover` means "read every source". Every run does now; history from when
  // only the weekly run did still carries false.
  return { run_on: report.run_on, discover: true, bySource: report.bySource,
    failed: (report.failedSources || []).length, written: report.totals?.written ?? 0 };
}

/** Warnings for `entry`, given the runs before it (oldest first). */
export function health(history, entry) {
  const out = [];

  // Compare like with like: an old daily run read far less of Meetup and
  // Eventbrite, so only a run that read every source is a yardstick.
  const prev = [...history].reverse().find((r) => r.discover === true);
  if (prev) {
    for (const [source, before] of Object.entries(prev.bySource || {})) {
      const now = entry.bySource?.[source] || 0;
      if (before >= MIN_COUNT && now < before * (1 - DROP)) {
        out.push(`${source} fell from ${before} to ${now} since ${prev.run_on} — a partial read? Check failed sources before publishing`);
      }
    }
  }

  if (entry.failed) out.push(`${entry.failed} source(s) failed — listed in data/feeds/last-run.json`);
  return out;
}
