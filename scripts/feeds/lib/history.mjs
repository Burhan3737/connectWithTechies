import { today } from '../../lib/today.mjs';

/**
 * Carrying the feed forward: when an upcoming event missing from this run was
 * taken down, and when it was only not looked for. This is asked only of events
 * the site does not show; a shown one stays whatever its source lists
 * (lib/merge.mjs; maintainer, 2026-12-27).
 *
 * An event vouched for by a source (feed_via) that was read in full this run,
 * and is not in it, was taken down by its organiser: cancelled or moved. Every
 * other absence proves nothing, so the event is kept:
 *  - its source failed (a flaky request is not a cancellation);
 *  - its source was not read at all this run. A --city run does not read the
 *    followed calendars of other cities, so their events must survive
 *    untouched, neither removed nor counted as a failure;
 *  - it names no source (a discovery hit: discovery reads only the first pages
 *    of a city, so absence there shows nothing).
 *
 * seenSources holds a source only after a successful, complete read.
 */
export const takenDown = (record, seenSources) => !!record.feed_via && seenSources.has(record.feed_via);

/**
 * Whether a read that returned `count` events may vouch for its source.
 * MLH, Devpost and confs.tech return an empty list when their request fails, so
 * an empty read of a source that held upcoming events is treated as a failed
 * read: its events are kept, with their locks, not taken down.
 */
//
// Only events still to come count as held: a source whose last event has passed
// (Databricks between tour seasons) lists nothing because there is nothing; its
// past records are only kept for their 60 days.
export const emptyReadVouches = (source, count, previous, on = today()) => count > 0
  || !previous.some((r) => r.feed_via === source && (!r.next_date || (r.next_date_end || r.next_date) >= on));
