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
});
