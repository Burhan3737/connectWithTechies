import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { slimDataset } from './eventsData.ts';

describe('slimDataset', () => {
  it('slimDataset drops undecided and not-tech events', () => {
    const event = (name: string, extra: Record<string, unknown>) => ({ name, city: 'Toronto', region: 'Ontario', country: 'Canada', url: 'https://x.example/', ...extra });
    const raw = JSON.stringify({
      generated_on: '2026-12-04', event_count: 3, city_count: 2,
      events: [event('Shown', { tech_decision: true }), event('Not tech', { tech_decision: false, city: 'Ottawa' }), event('Undecided', {})],
    });
    const out = JSON.parse(slimDataset(raw));
    expect(out.events.map((e: { name: string }) => e.name)).toEqual(['Shown']);
    expect(out.event_count).toBe(1);
    expect(out.city_count).toBe(1);
    expect(out.events[0]).not.toHaveProperty('tech_decision');
  });

  it('files an event under a company only by its source or its hand-checked id', () => {
    const event = (name: string, extra: Record<string, unknown>) => ({ name, city: 'Toronto', region: 'Ontario', country: 'Canada', url: 'https://x.example/', tech_decision: true, ...extra });
    const raw = JSON.stringify({
      generated_on: '2026-12-04',
      events: [
        event('Builder Loft night', { feed_via: 'awsbuilder', feed_organiser_id: 'title:awsbuilder:Toronto:x' }),
        event('DeepMind talk', { feed_via: 'luma-cal:cal-dm', feed_organiser_id: 'luma-cal:cal-dm' }),
        event('Found by city search', { feed_via: '', feed_organiser_id: 'luma-cal:cal-dm' }),
        event('AWS re:Invent', { hand_checked: true, id: 'aws-re-invent-las-vegas' }),
        event('AWS User Group Toronto', { feed_via: 'meetup:aws-toronto', feed_organiser_id: 'meetup:aws-toronto' }),
        event('Same id, not hand-checked', { id: 'aws-re-invent-las-vegas', feed_via: 'luma' }),
      ],
    });
    const companies = JSON.stringify({ companies: [
      { name: 'Amazon Web Services', sources: ['awsbuilder'], events: ['aws-re-invent-las-vegas'] },
      { name: 'Google', sources: ['luma-cal:cal-dm'] },
    ] });
    const out = JSON.parse(slimDataset(raw, companies));
    expect(out.events.map((e: { company?: string }) => e.company ?? null))
      .toEqual(['Amazon Web Services', 'Google', 'Google', 'Amazon Web Services', null, null]);
  });

  it('ships no company field without a registry', () => {
    const raw = JSON.stringify({ generated_on: 'x', events: [{ name: 'a', city: 'c', region: 'r', country: 'Canada', url: 'u', tech_decision: true, feed_via: 'awsbuilder' }] });
    expect(JSON.parse(slimDataset(raw)).events[0]).not.toHaveProperty('company');
  });

  it('the real registry names only hand-checked events and organisers that exist', () => {
    // Tests run from the repo root (npm test), where the data lives.
    const data = (f: string) => JSON.parse(readFileSync(join(process.cwd(), 'data', f), 'utf8'));
    const reg = data('feeds/companies.json');
    const events = data('events.json').events as Record<string, unknown>[];
    const orgs = data('feeds/organisers.json');
    const orgIds = new Set((Array.isArray(orgs) ? orgs : orgs.organisers ?? Object.values(orgs)).map((o: { id: string }) => o.id));
    const handChecked = new Set(events.filter((e) => e.hand_checked === true).map((e) => e.id));
    const adapters = new Set(['awsbuilder', 'databricks', 'microsoft']);
    const names = reg.companies.map((c: { name: string }) => c.name);
    expect(new Set(names).size).toBe(names.length);
    const missing: string[] = [];
    for (const c of reg.companies) {
      for (const id of c.events ?? []) if (!handChecked.has(id)) missing.push(`${c.name}: event ${id}`);
      for (const s of c.sources ?? []) if (!adapters.has(s) && !orgIds.has(s)) missing.push(`${c.name}: source ${s}`);
    }
    expect(missing).toEqual([]);
  });
});
