/** "Missed an event?": adds an open row to data/review/REPORTED.tsv, which /discover-events works through. */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const HEADER = ['reported_on', 'what', 'url', 'note', 'status', 'outcome'];

export function addMissed(file, input, today) {
  let url;
  // The URL parser drops tabs and line breaks, so a pasted link cannot break the row.
  try { url = new URL(String(input ?? '').trim()); } catch { return 'invalid'; }
  if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return 'invalid';
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const open = text.split(/\r?\n/).map((l) => l.split('\t')).some((c) => c[2] === url.href && c[4] === 'open');
  if (open) return 'exists';
  const what = (url.hostname + url.pathname).replace(/\/$/, '');
  const row = [today, what, url.href, '', 'open', ''].join('\t');
  appendFileSync(file, `${text ? (text.endsWith('\n') ? '' : '\n') : `${HEADER.join('\t')}\n`}${row}\n`, 'utf8');
  return 'added';
}
