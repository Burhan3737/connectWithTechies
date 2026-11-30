/**
 * The three word lists, and the one rule that reads them.
 *
 * data/feeds/word-lists.json holds every term the tech check knows, in three
 * lists (docs/superpowers/specs/2026-11-28-title-word-tiers-design.md):
 *
 *   sure     names a tech subject outright ("hackathon", "ai agent")
 *   hint     might be tech ("ai", "founders", "claude")
 *   nontech  seen in a title, means the event is not a tech event ("yoga")
 *
 * classifyText(text, lists) -> { verdict, sure, hint, nontech }
 *   verdict 'sure'  any sure term
 *           'drop'  hint terms and a non-tech term, or a non-tech term alone
 *           'hint'  hint terms only
 *           'none'  no term from any list
 *
 * Matching is lower-cased and whole-word, and terms can be phrases: the longest
 * match wins, so "ai agent" is sure although "ai" alone is a hint. A phrase can
 * only promote, never demote. There is no false-friends step: a word that also
 * appears in a misleading phrase is a hint, never sure.
 *
 * Text is matched twice: as written (dots, slashes and hyphens kept, for terms
 * that carry them: "node.js", "ui/ux", "co-founder") and with that punctuation
 * split into spaces ("Claude AI.", "Ex-Google", "Founders/Investors"). A term is
 * matched against the split copy in its own split form; a term that starts with
 * punctuation (".net") only against the kept copy, since split it would be a
 * bare everyday word.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LISTS_PATH = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'data', 'feeds', 'word-lists.json');
export const KINDS = ['sure', 'hint', 'nontech'];

const cache = new Map();

/** The three lists, as arrays of terms. Read once per path. */
export function loadLists(path = LISTS_PATH) {
  if (!cache.has(path)) {
    const json = JSON.parse(readFileSync(path, 'utf8'));
    const lists = {};
    for (const k of KINDS) lists[k] = (json[k] || []).map((e) => (typeof e === 'string' ? e : e.term)).filter(Boolean);
    cache.set(path, lists);
  }
  return cache.get(path);
}

const tok = (s) => s.split(' ').filter(Boolean);
const splitForm = (t) => t.replace(/[./-]+/g, ' ').replace(/\s+/g, ' ').trim();

/** The kept and split copies of a text, as token arrays. */
export function tokens(s) {
  const kept = String(s || '').toLowerCase()
    // "Boston/Mass", "Boston, Mass.": the state, not a church Mass.
    .replace(/([a-z])\s*[/,]\s*mass\b/g, '$1 massachusetts')
    // "Waterloo.dev", "Plain.ai": the domain ending is a word.
    .replace(/\.(dev|ai|io|tech)\b/g, ' $1')
    .replace(/[^a-z0-9+#./-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return { kept: tok(kept), split: tok(splitForm(kept)) };
}

// One matcher per lists object, built on first use.
const matchers = new WeakMap();
function matcherFor(lists) {
  if (matchers.has(lists)) return matchers.get(lists);
  const byFirst = new Map();
  for (const kind of KINDS) {
    for (const term of lists[kind] || []) {
      const t = String(term).toLowerCase().trim();
      if (!t) continue;
      const lead = /^[./-]/.test(t);
      const toks = tok(lead ? t : splitForm(t));
      if (!toks.length) continue;
      if (!byFirst.has(toks[0])) byFirst.set(toks[0], []);
      byFirst.get(toks[0]).push({ term: t, kind, lead, toks });
    }
  }
  matchers.set(lists, byFirst);
  return byFirst;
}

/** Judge one text against the three lists. */
export function classifyText(text, lists) {
  const byFirst = matcherFor(lists);
  const copies = tokens(text);
  const spans = [];
  for (const [copy, arr] of Object.entries(copies)) {
    for (let i = 0; i < arr.length; i++) {
      for (const e of byFirst.get(arr[i]) || []) {
        if ((copy === 'kept') !== e.lead) continue;
        if (e.toks.every((t, j) => arr[i + j] === t)) spans.push({ ...e, copy, s: i, e: i + e.toks.length });
      }
    }
  }
  // Longest match wins: a span lying inside a longer span of the same copy is not counted.
  const live = spans.filter((a) => !spans.some((b) => b !== a && b.copy === a.copy && b.s <= a.s && a.e <= b.e
    && (b.e - b.s) > (a.e - a.s)));
  const pick = (k) => [...new Set(live.filter((x) => x.kind === k).map((x) => x.term))];
  const sure = pick('sure'), hint = pick('hint'), nontech = pick('nontech');
  const verdict = sure.length ? 'sure' : hint.length ? (nontech.length ? 'drop' : 'hint') : nontech.length ? 'drop' : 'none';
  return { verdict, sure, hint, nontech };
}
