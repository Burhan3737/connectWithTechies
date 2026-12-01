/**
 * Area 1 — the term matcher (plan Task 1) and the step-1 tech check (Task 2).
 * Spec: "The rule", "Decision order for one event", "More context per event" (option 3a),
 * "Decided on the lists".
 */
import { join } from 'node:path';
import { FIX, fn, fixture, result, short, realWordListsPath, libPath, NotImplemented } from '../lib/harness.mjs';

const TERMS = 'scripts/feeds/lib/terms.mjs';
const REL = 'scripts/feeds/lib/relevance.mjs';

/** The fixture lists as the plain { sure, hint, nontech } string arrays classifyText takes. */
function L() {
  const raw = fixture('word-lists.json');
  return { sure: raw.sure.map((t) => t.term), hint: raw.hint.map((t) => t.term), nontech: raw.nontech.map((t) => t.term) };
}
const lc = (a) => (Array.isArray(a) ? a.map((s) => String(s).toLowerCase()) : []);
const has = (a, t) => lc(a).includes(t);
const show = (v) => (v ? `${v.verdict} sure=${short(v.sure, 40)} hint=${short(v.hint, 40)} nontech=${short(v.nontech, 40)}` : String(v));
const showJ = (v) => (v ? `keep=${v.keep} undecided=${v.undecided} by=${v.by} reason=${short(v.reason, 60)}` : String(v));

async function classify() { return fn(TERMS, 'classifyText'); }
async function judge() {
  const j = await fn(REL, 'judge');
  const lists = L();
  return (e, opts = {}) => j(e, { lists, ...opts });
}

export default {
  area: '1',
  name: 'Term matcher and tech check (Tasks 1-2)',
  cases: [
    {
      id: '1.01', title: 'loadLists(path) reads sure/hint/nontech term strings from a word-lists file',
      source: 'plan Task 1 Interfaces; spec "How the lists get made"',
      async run() {
        const loadLists = await fn(TERMS, 'loadLists');
        const got = loadLists(join(FIX, 'word-lists.json'));
        const want = L();
        const ok = ['sure', 'hint', 'nontech'].every((k) => JSON.stringify(lc(got?.[k]).sort()) === JSON.stringify([...want[k]].sort()));
        return result(ok, `sure ${want.sure.length}, hint ${want.hint.length}, nontech ${want.nontech.length} terms, as strings`,
          `sure ${got?.sure?.length}, hint ${got?.hint?.length}, nontech ${got?.nontech?.length}; first sure ${short(got?.sure?.[0], 30)}`);
      },
    },
    {
      id: '1.02', title: 'a sure term keeps the title even beside a non-tech term',
      source: 'spec "The rule" (sure: kept whatever else it says); "Decided on the lists" (kids/teens + sure)',
      async run() {
        const v = (await classify())('Hackathon for Teens', L());
        return result(v?.verdict === 'sure' && has(v.sure, 'hackathon') && has(v.nontech, 'teens'),
          'verdict sure, sure [hackathon], nontech [teens]', show(v));
      },
    },
    {
      id: '1.03', title: 'hint terms plus a non-tech term drop, naming both',
      source: 'spec "Decision order" step 4',
      async run() {
        const v = (await classify())('Startup Founders Poker Night', L());
        return result(v?.verdict === 'drop' && has(v.hint, 'founders') && has(v.hint, 'startup') && has(v.nontech, 'poker'),
          'verdict drop, hint [startup, founders], nontech [poker]', show(v));
      },
    },
    {
      id: '1.04', title: 'hint terms only keep (verdict hint)',
      source: 'spec "Decision order" step 5',
      async run() {
        const v = (await classify())('Data Builders Breakfast', L());
        return result(v?.verdict === 'hint' && has(v.hint, 'data') && has(v.hint, 'builders') && !lc(v.nontech).length,
          'verdict hint, hint [data, builders], nontech []', show(v));
      },
    },
    {
      id: '1.05', title: 'a non-tech term with no tech term drops, hint list empty',
      source: 'spec "Decision order" step 6',
      async run() {
        const v = (await classify())('Riverside Wine Tasting', L());
        return result(v?.verdict === 'drop' && !lc(v.hint).length && !lc(v.sure).length && has(v.nontech, 'wine tasting'),
          'verdict drop, sure [], hint [], nontech [wine tasting]', show(v));
      },
    },
    {
      id: '1.06', title: 'no term from any list -> none (undecided)',
      source: 'spec "Decision order" step 7',
      async run() {
        const v = (await classify())('Ugly Sweater Party', L());
        return result(v?.verdict === 'none' && !lc(v.sure).length && !lc(v.hint).length && !lc(v.nontech).length,
          'verdict none, all lists empty', show(v));
      },
    },
    {
      id: '1.07', title: 'longest match wins: "rust lang" is sure and consumes the hint "rust"',
      source: 'spec "The rule" (phrases, longest match wins; a phrase only promotes)',
      async run() {
        const c = await classify();
        const a = c('Intro to Rust Lang', L());
        const b = c('Rust Belt Startup Mixer', L());
        const ok = a?.verdict === 'sure' && has(a.sure, 'rust lang') && !has(a.hint, 'rust') && b?.verdict === 'hint' && has(b.hint, 'rust');
        return result(ok, '"Intro to Rust Lang" sure [rust lang] with no hint rust; "Rust Belt Startup Mixer" hint incl. rust',
          `A: ${show(a)} | B: ${show(b)}`);
      },
    },
    {
      id: '1.08', title: 'whole-word, case-blind, punctuation-split matching',
      source: 'plan Task 1 (lower-case, whole-word, punctuation-split)',
      async run() {
        const c = await classify();
        const a = c('Maintaining Sustainable Gardens', L());   // "ai" inside words
        const b = c('Postyoga Stretch', L());                   // "yoga" inside a word
        const d = c('AI-Powered Founders Mixer', L());          // hyphen splits
        const e = c('HACKATHON: Winter Edition!', L());         // upper case + punctuation
        const ok = a?.verdict === 'none' && !has(a.hint, 'ai') && b?.verdict === 'none'
          && d?.verdict === 'hint' && has(d.hint, 'ai') && has(d.hint, 'founders') && e?.verdict === 'sure';
        return result(ok, 'Maintaining.. none; Postyoga.. none; AI-Powered Founders.. hint [ai, founders]; HACKATHON: .. sure',
          `${a?.verdict}; ${b?.verdict}; ${d?.verdict} ${short(d?.hint, 30)}; ${e?.verdict}`);
      },
    },
    {
      id: '1.09', title: 'real lists: "ai" alone is a hint, "ai agent" is sure',
      source: 'spec "The rule" ("ai" alone is a hint, "ai agent" is sure)',
      async run() {
        const loadLists = await fn(TERMS, 'loadLists');
        if (!realWordListsPath()) throw new NotImplemented('data/feeds/word-lists.json (real lists)');
        const lists = loadLists(libPath('data/feeds/word-lists.json'));
        const c = await classify();
        const a = c('AI Agent Office Hours', lists);
        const b = c('AI Office Hours', lists);
        return result(a?.verdict === 'sure' && b?.verdict === 'hint', '"AI Agent Office Hours" sure; "AI Office Hours" hint',
          `${a?.verdict} ${short(a?.sure, 30)}; ${b?.verdict} ${short(b?.hint, 30)}`);
      },
    },
    {
      id: '1.10', title: 'tech board keeps a non-tech title with no check',
      source: 'spec "Decision order" step 2 (board)',
      async run() {
        const v = (await judge())({ title: 'Wine Tasting Social', description: '', calendarDescription: '', hosts: [] }, { sourceIsTech: true });
        return result(v?.keep === true && v.by === 'board' && !v.undecided, 'keep, by board, not undecided', showJ(v));
      },
    },
    {
      id: '1.11', title: 'marked organiser skips the title check; unmarked, hint + non-tech is kept (mixed) for the AI pass',
      source: 'spec "Decision order" steps 2 and 4 (revised 2026-11-30: hint + non-tech goes to the AI pass); "Organiser tech marks"',
      async run() {
        const j = await judge();
        const e = { title: 'Startup Founders Poker Night', description: '', calendarDescription: '', hosts: [] };
        const a = j(e, { organiserIsTech: true });
        const b = j(e, { organiserIsTech: false });
        const reasonOk = /poker/i.test(b?.reason || '') && /(founders|startup)/i.test(b?.reason || '');
        return result(a?.keep === true && a.by === 'organiser' && b?.keep === true && b.mixed === true && !b.undecided && b.by === 'title' && reasonOk,
          'marked: keep by organiser; unmarked: keep by title, mixed, reason names poker and founders/startup',
          `marked: ${showJ(a)} | unmarked: ${showJ(b)} mixed=${b?.mixed}`);
      },
    },
    {
      id: '1.12', title: 'a title verdict is never overridden by the description or context',
      source: 'spec "More context per event" (option 3a: title first; 3b rejected)',
      async run() {
        const j = await judge();
        const a = j({ title: 'AI Breakfast Club', description: 'yoga and wine tasting after', calendarDescription: '', hosts: [] });
        const b = j({ title: 'Sunday Knitting Circle', description: '', calendarDescription: 'a machine learning community', hosts: [] });
        return result(a?.keep === true && a.by === 'title' && b?.keep === false && b.by === 'title',
          'hint title + non-tech description: keep by title; non-tech title + sure context: drop by title',
          `A: ${showJ(a)} | B: ${showJ(b)}`);
      },
    },
    {
      id: '1.13', title: 'undecided title: calendar description and hosts decide (keep by context)',
      source: 'spec "More context per event" (description, calendar description, hosts)',
      async run() {
        const j = await judge();
        const a = j({ title: 'Tuesday Gathering', description: '', calendarDescription: 'A community for machine learning practitioners', hosts: [] });
        const b = j({ title: 'Fireside Chat', description: '', calendarDescription: '', hosts: ['Rust Lang Toronto'] });
        return result(a?.keep === true && a.by === 'context' && !a.undecided && b?.keep === true && b.by === 'context' && !b.undecided,
          'both keep by context, not undecided (calendar description; host name)', `A: ${showJ(a)} | B: ${showJ(b)}`);
      },
    },
    {
      id: '1.14', title: 'undecided title: non-tech context drops; hint + non-tech context is kept (mixed) for the AI pass',
      source: 'spec "More context per event" (same rule applied to the context; revised 2026-11-30)',
      async run() {
        const j = await judge();
        const a = j({ title: 'Sunday Social', description: 'Morning yoga, then the run club', calendarDescription: '', hosts: [] });
        const b = j({ title: 'Weekend Meetup', description: 'A founders yoga retreat', calendarDescription: '', hosts: [] });
        return result(a?.keep === false && a.by === 'context' && b?.keep === true && b.mixed === true && b.by === 'context',
          'A drops by context; B keeps by context, mixed', `A: ${showJ(a)} | B: ${showJ(b)} mixed=${b?.mixed}`);
      },
    },
    {
      id: '1.15', title: 'no term anywhere: kept as undecided (also with optional fields absent)',
      source: 'spec "Decision order" step 7; "More context per event" (still none -> undecided)',
      async run() {
        const j = await judge();
        const a = j({ title: 'Ugly Sweater Party', description: '', calendarDescription: '', hosts: [] });
        const b = j({ title: 'Ugly Sweater Party' });   // context fields missing entirely
        return result(a?.keep === true && a.undecided === true && a.by === 'none' && b?.keep === true && b.undecided === true && b.by === 'none',
          'keep, undecided, by none (both with empty and with missing context fields)', `A: ${showJ(a)} | B: ${showJ(b)}`);
      },
    },
  ],
};
