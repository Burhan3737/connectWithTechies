/**
 * Step 1's tech check: could you meet tech people here?
 *
 * The order is the spec's ("Decision order for one event", option 3a, in
 * docs/superpowers/specs/2026-11-28-title-word-tiers-design.md):
 *
 *   1. a tech-only board (MLH, Devpost, confs.tech...)   keep        by 'board'
 *   2. an organiser marked tech (organisers.json)       keep        by 'organiser'
 *   3. the title, against the three word lists:
 *        sure / hints only                             keep        by 'title'
 *        hints + non-tech, or non-tech only            drop        by 'title'
 *   4. only when the title has no term from any list: the same rule on the
 *      description, the host calendar's description and the hosts' names
 *                                                      keep / drop by 'context'
 *   5. no term anywhere                                 keep, undecided   by 'none'
 *
 * Nothing here judges organisers, and nothing here is final: every kept event
 * that is not from a board or a marked organiser is decided later by the AI
 * tech pass. The verdict is only "worth keeping until then".
 *
 *   judge(e, { sourceIsTech, organiserIsTech, lists })
 *     e: { title, description, calendarDescription, hosts: string[] }
 *     -> { keep, undecided, by, reason }
 */
import { classifyText, loadLists } from './terms.mjs';

const describe = (where, c) => {
  const parts = [];
  if (c.sure.length) parts.push(`sure ${c.sure.slice(0, 3).join(', ')}`);
  else if (c.hint.length) parts.push(`hint ${c.hint.slice(0, 3).join(', ')}`);
  if (!c.sure.length && c.nontech.length) parts.push(`non-tech ${c.nontech.slice(0, 3).join(', ')}`);
  return `${where}: ${parts.join(' + ')}`;
};

/** The last-run.json `counts` bucket a judge() result falls in. */
export function countKey(v) {
  if (v.by === 'board' || v.by === 'organiser') return v.by;
  if (v.by === 'none') return 'undecided';
  if (v.by === 'context') return v.keep ? 'context' : 'dropped_context';
  if (!v.keep) return 'dropped_title';
  return /^title: sure /.test(v.reason) ? 'title_sure' : 'title_hint';
}

export function judge(e, { sourceIsTech = false, organiserIsTech = false, lists = loadLists() } = {}) {
  if (sourceIsTech) return { keep: true, undecided: false, by: 'board', reason: 'tech board' };
  if (organiserIsTech) return { keep: true, undecided: false, by: 'organiser', reason: 'organiser marked tech' };

  const title = classifyText(e?.title, lists);
  if (title.verdict !== 'none') {
    return { keep: title.verdict !== 'drop', undecided: false, by: 'title', reason: describe('title', title) };
  }

  const hosts = Array.isArray(e?.hosts) ? e.hosts : [];
  const context = classifyText([e?.description, e?.calendarDescription, ...hosts].filter(Boolean).join(' '), lists);
  if (context.verdict !== 'none') {
    return { keep: context.verdict !== 'drop', undecided: false, by: 'context', reason: describe('context', context) };
  }
  return { keep: true, undecided: true, by: 'none', reason: 'no term in title or context' };
}
