#!/usr/bin/env node
/**
 * Offline checks for the feed's parsing — no network. Each adapter is fed a
 * small fixture shaped like the real payload, and the output is checked field
 * by field. These exist because a parsing slip corrupts data silently: a
 * whitespace regex missing its backslash once stripped every "s" from every
 * Meetup description, and nothing failed.
 *
 *   node scripts/feeds/selftest.mjs
 */
import { readApollo } from './adapters/meetup.mjs';
import { toEvent as lumaEvent, discover as lumaDiscover, sweepCategories, CATEGORIES, AREAS } from './adapters/luma.mjs';
import { toEvent as eventbriteEvent } from './adapters/eventbrite.mjs';
import { devpostRange, looksLikeVenue, devpostPageDone, devpostEvent, devEventWanted } from './adapters/datasets.mjs';
import { toEvent as guildEvent } from './adapters/guild.mjs';
import { toEvent as localistEvent, merge as localistMerge, localistPageDone } from './adapters/localist.mjs';
import { eventSitemaps as bevyMonths, sitemapEvents as bevySitemapEvents, readChapters as bevyChapters, chapterOf as bevyChapterOf,
  pastByUrl as bevyPastByUrl, notEnded as bevyNotEnded, plan as bevyPlan, tooMany as bevyTooMany, trimPage as bevyTrim, toEvent as bevyEvent } from './adapters/bevy.mjs';
import { awsBuilderEvent, databricksEvent, microsoftEvent } from './adapters/companies.mjs';
import { takenDown, emptyReadVouches } from './lib/history.mjs';
import { typeOf } from './lib/type.mjs';
import { coreName, coverageIndex, isCovered, decisions, usCaHint, returning, toTsv, genericCore } from './returning.mjs';
import { today } from '../lib/today.mjs';
import { parseIcal } from './lib/ical.mjs';
import { fromText, fromParts, localDate, sameOffset, isUsCaZone } from './lib/geo.mjs';
import { judge, countKey } from './lib/relevance.mjs';
import { assignedJson } from './lib/http.mjs';
import { runEntry, health } from './lib/health.mjs';
import { loadLists, classifyText } from './lib/terms.mjs';
import { needsDetails, parseDescription, lockNotTech } from './lib/details.mjs';
import { parseRunArgs } from './lib/args.mjs';
import { mergeRun, checkHandChecked } from './lib/merge.mjs';
import { refreshOne, fingerprint, trimPage } from './lib/handchecked.mjs';
import { jsonLdEvents } from '../lib/date-match.mjs';
import { followed, calendarUrlFor, organiserFromId, proposeOrganiser, feedOrganiserId } from './lib/organisers.mjs';

let failed = 0, passed = 0;
function ok(cond, label, detail = '') {
  if (cond) passed++; else failed++;
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${label}${detail ? `  — ${detail}` : ''}`);
}

const PROSE = 'Pass the sessions, sips and snacks.\n\nSee   you  soon — sincerely, the organisers.';
const PROSE_FLAT = 'Pass the sessions, sips and snacks. See you soon — sincerely, the organisers.';

console.log('Meetup');
{
  const apollo = {
    'Event:1': { __typename: 'Event', id: '1', title: 'Seattle Python Meetup', dateTime: '2026-10-14T18:30:00-07:00',
      eventUrl: 'https://www.meetup.com/seapy/events/1/', eventType: 'PHYSICAL', description: PROSE,
      venue: { __ref: 'Venue:9' }, group: { __ref: 'Group:seapy' } },
    'Event:2': { __typename: 'Event', id: '2', title: 'Online only', dateTime: '2026-10-15T18:30:00-07:00',
      eventUrl: 'https://www.meetup.com/seapy/events/2/', eventType: 'ONLINE', group: { __ref: 'Group:seapy' } },
    'Venue:9': { name: 'Fremont Hall', city: 'Seattle', state: 'WA', country: 'us' },
    'Group:seapy': { urlname: 'seapy', name: 'Seattle Python' },
  };
  const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { __APOLLO_STATE__: apollo } } })}</script>`;
  const found = readApollo(html);
  ok(found.length === 1, 'keeps in-person events, drops online ones', `${found.length}`);
  const [e, g] = found[0];
  ok(e.description === PROSE_FLAT, 'description: whitespace collapsed, letters intact', e.description);
  ok(e.start_date === '2026-10-14', 'date is the local calendar date from the offset timestamp');
  ok(e.place?.city === 'Seattle' && e.place?.region === 'Washington', 'place from venue', JSON.stringify(e.place));
  ok(g.urlname === 'seapy', 'group dereferenced');
}

console.log('\nLuma');
{
  const e = lumaEvent({
    event: { api_id: 'evt-1', name: 'SF Builders Night', url: 'sf-builders', start_at: '2026-10-08T01:00:00.000Z',
      end_at: '2026-10-08T04:00:00.000Z', timezone: 'America/Los_Angeles', location_type: 'offline',
      geo_address_info: { city: 'San Francisco', region: 'California', country: 'United States', address: '1 Market St' } },
    ticket_info: { is_free: true },
  }, { api_id: 'cal-1', name: 'Builders' });
  ok(e.start_date === '2026-10-07', '6pm Pacific stays on its local day, not the UTC one', e.start_date);
  ok(e.url === 'https://luma.com/sf-builders' && e.cost === 'free', 'link and cost');
  ok(e.place?.city === 'San Francisco', 'place from geo_address_info');
  const abroad = lumaEvent({ event: { api_id: 'evt-2', name: 'x', url: 'x', start_at: '2026-10-08T10:00:00Z',
    timezone: 'Europe/Dublin', geo_address_info: { city: 'Dublin', region: 'County Dublin', country: 'Ireland' } } }, {});
  ok(abroad.place === null, 'an event outside the US and Canada gets no place');
  ok(abroad.tz === 'Europe/Dublin', 'the event keeps its own time zone, for the abroad check', abroad.tz);

  // A hidden address: Luma sends {mode: 'obfuscated'} and no city. The city is
  // taken from the title, only when it is in the event's own time zone.
  const hidden = (name, tz, start = '2026-12-10T18:00:00Z', extra = {}) => lumaEvent({ event: { api_id: 'evt-h', name, url: 'h',
    start_at: start, timezone: tz, location_type: 'offline', geo_address_info: { mode: 'obfuscated', ...extra } } }, {});
  const at = (p) => (p ? `${p.city}, ${p.region}` : 'null');
  ok(at(hidden('Claude SMB Workshop with International Founders Network - Austin', 'America/Chicago').place) === 'Austin, Texas',
    'hidden address: "… - Austin" in Central time is Austin, Texas');
  ok(at(hidden('Chicago | Fable 5.2 Build Day', 'America/Chicago').place) === 'Chicago, Illinois', 'hidden address: "Chicago | …"');
  ok(at(hidden('Claude SMB Workshop with Being Ready: Los Angeles', 'America/Los_Angeles').place) === 'Los Angeles, California',
    'hidden address: "…: Los Angeles"');
  ok(at(hidden('Top Producer Real Estate Agent AI Panel + Claude Workshop | Largo', 'America/New_York').place) === 'Largo, Florida'
    || hidden('Top Producer Real Estate Agent AI Panel + Claude Workshop | Largo', 'America/New_York').place === null,
    'hidden address: "… | Largo" is Largo or nothing, never a guess elsewhere');
  ok(at(hidden('Claude SMB Workshop with ASMR Automations - Vancouver', 'America/Vancouver').place) === 'Vancouver, British Columbia',
    'hidden address: Vancouver in Pacific time on a Canadian zone is Vancouver, BC');
  ok(hidden('Munich | Claude and Coffee', 'Europe/Berlin').place === null, 'hidden address: a European city stays unplaced');
  ok(hidden('Paris | Claude Meetup', 'Europe/Paris').place === null, 'hidden address: Paris in Paris time is not Paris, Texas');
  ok(hidden('Toronto | Claude Meetup', 'America/Los_Angeles').place === null, 'hidden address: a city in another zone than the event is refused');
  ok(hidden('Building Frontier Products with Agents: A Workshop', 'America/Los_Angeles').place === null, 'hidden address: no city in the title, no place');
  // Review findings 1-2: the clock alone does not tell countries apart, and a bare word is not always a city.
  ok(hidden('Cambridge | AI Meetup', 'America/Toronto').place?.country !== 'United States', 'a Canadian zone never places in the US (Cambridge is not Massachusetts)');
  ok(hidden('Durango | AI Meetup', 'America/Mexico_City', '2027-07-10T18:00:00Z').place === null, 'a Mexican zone is never placed, though its clock matches Colorado\'s');
  ok(hidden('Toronto | x', 'America/Bogota').place === null, 'a South American zone is never placed, though its clock matches Toronto\'s');
  ok(hidden('Kickoff: Columbia', 'America/New_York').place === null, 'an ordinary word ("Columbia") after a colon is not a city');
  ok(hidden('Welcome Night | Columbia', 'America/New_York').place === null, '"Columbia" is refused in any position: a university as often as a city');
  ok(at(hidden('AI Builders - Portland', 'America/Los_Angeles').place) === 'Portland, Oregon', 'a name in two states is settled by the clock (Portland in Pacific time is Oregon)');
  ok(at(hidden('Workshop - Washington, DC', 'America/New_York').place) === 'Washington, District of Columbia', '"City, ST" in a title is placed from its own region');
  const virtual = lumaEvent({ event: { api_id: 'evt-v', name: 'Claude SMB Workshop with Table Brick - Virtual', url: 'v',
    start_at: '2026-12-10T18:00:00Z', timezone: 'America/Los_Angeles', location_type: 'zoom', geo_address_info: { mode: 'obfuscated' } } }, {});
  ok(virtual.online === true, 'hidden address, online: stays online (dropped by the gate)');
  ok(at(hidden('Claude Code Workshop - Washington, DC', 'America/New_York', undefined,
    { city: 'Washington', region: 'District of Columbia', country: 'United States' }).place) === 'Washington, District of Columbia',
    'obfuscated but with a city: Luma\'s own city is used');
  ok(sameOffset('America/Detroit', 'America/New_York', '2026-12-10T18:00:00Z') && !sameOffset('America/Chicago', 'America/New_York', '2026-12-10T18:00:00Z'),
    'sameOffset compares the clock, not the zone name');
  ok(isUsCaZone('America/Indiana/Indianapolis') && isUsCaZone('America/Toronto') && !isUsCaZone('America/Mexico_City') && !isUsCaZone('Europe/Berlin'),
    'US/Canadian time zones told from the rest of the Americas');

  // The city search carries hosts, featured guests, the host calendar's short
  // description and the number going with every event: kept as context for the tech check.
  const ctx = lumaEvent({
    event: { api_id: 'evt-3', name: 'Runtime', url: 'runtime', start_at: '2026-12-08T01:00:00.000Z', timezone: 'America/Toronto',
      geo_address_info: { city: 'Toronto', region: 'Ontario', country: 'Canada' } },
    hosts: [{ name: 'Ada Lovelace' }, { name: 'Grace Hopper' }], featured_guests: [{ name: 'Grace Hopper' }, { name: 'Alan Kay' }],
    guest_count: 140, calendar: { api_id: 'cal-9', description_short: 'AI infrastructure that developers love' },
  }, { api_id: 'cal-9', name: 'Modal' });
  ok(ctx.hosts.join() === 'Ada Lovelace,Grace Hopper,Alan Kay', 'hosts and featured guests, each once', ctx.hosts.join());
  ok(ctx.calendarDescription === 'AI infrastructure that developers love' && ctx.guestCount === 140, 'calendar description and number going kept');
  ok(e.hosts.length === 0 && e.calendarDescription === '' && e.guestCount === null, 'an entry without them (a calendar read) gets empty context');

  ok(feedOrganiserId({ feed: 'luma', organiser: { id: 'cal-9' } }, 'Runtime') === 'luma-cal:cal-9', 'a Luma event: its calendar ID');
  ok(feedOrganiserId({ feed: 'meetup', organiser: { id: 'sf-python' } }, 'x') === 'meetup:sf-python', 'a Meetup event: its group');
  ok(feedOrganiserId({ feed: 'luma', registryId: 'luma-cal:cal-1', organiser: { id: 'cal-1' } }, 'x') === 'luma-cal:cal-1', 'a followed calendar: its ID');
  const stand = feedOrganiserId({ feed: 'devpost', place: { city: 'Toronto' }, organiser: null }, 'Hack the North');
  ok(stand === 'title:devpost:Toronto:Hack the North', 'no organiser ID from the site: the title stand-in', stand);

  const keyFor = (e, ctx) => countKey(judge({ title: '', description: '', calendarDescription: '', hosts: [], ...e }, { lists: loadLists(), ...ctx }));
  ok(keyFor({ title: 'x' }, { sourceIsTech: true }) === 'board' && keyFor({ title: 'x' }, { organiserIsTech: true }) === 'organiser',
    'counted: board, organiser');
  ok(keyFor({ title: 'Hackathon Weekend' }) === 'title_sure' && keyFor({ title: 'AI Night' }) === 'title_hint'
    && keyFor({ title: 'Founders Yoga' }) === 'title_mixed' && keyFor({ title: 'Donation Yoga Class' }) === 'dropped_title',
    'counted: title sure, hint, mixed, dropped');
  ok(keyFor({ title: 'Runtime', calendarDescription: 'developers' }) === 'context' && keyFor({ title: 'Runtime', description: 'yoga' }) === 'dropped_context'
    && keyFor({ title: 'Runtime' }) === 'undecided', 'counted: context kept, context dropped, undecided');
}

console.log('\nEventbrite');
{
  const e = eventbriteEvent({
    id: '123456789012', name: 'Austin AI Meetup', url: 'https://www.eventbrite.com/e/x-123456789012?aff=1',
    start_date: '2026-11-05', end_date: '2026-11-05', summary: PROSE, primary_organizer_id: '42',
    primary_venue: { name: 'Capital Factory', address: { city: 'Austin', region: 'TX', country: 'US' } },
    tags: [{ display_name: 'High Tech' }], ticket_availability: { is_free: true },
  });
  ok(e.description === PROSE_FLAT, 'summary: whitespace collapsed, letters intact', e.description);
  ok(e.url === 'https://www.eventbrite.com/e/x-123456789012', 'tracking query stripped from the link');
  ok(e.platformTech === 'eventbrite' && e.organiser.id === 'eventbrite:42', 'High Tech tag and organiser id kept');
  ok(e.place?.region === 'Texas', 'region code resolved', e.place?.region);
  ok(eventbriteEvent({ is_online_event: true, start_date: '2026-11-05' }) === null, 'online events dropped');
}

console.log('\nDevpost dates');
ok(JSON.stringify(devpostRange('Oct 10 - 11, 2026')) === '["2026-10-10","2026-10-11"]', 'same-month range');
ok(JSON.stringify(devpostRange('Dec 30 - Jan 02, 2027')) === '["2026-12-30","2027-01-02"]', 'range across new year');
ok(JSON.stringify(devpostRange('Oct 10, 2026')) === '["2026-10-10","2026-10-10"]', 'single day');

console.log('\nDevpost past editions');
{
  const since = '2025-04-01';
  ok(devpostPageDone([], since) === true && devpostPageDone([]) === true, 'an empty page ends the listing');
  ok(devpostPageDone(['2025-01-10', '2024-11-02', '2025-03-30'], since) === true, 'every event older than since: stop');
  ok(devpostPageDone(['2024-05-05', '2026-03-06', '2026-02-20'], since) === false, 'a pinned old item among new ones: continue');
  ok(devpostPageDone(['2025-04-01', '2025-01-01'], since) === false, 'an event on the since day is not older');
  ok(devpostPageDone([null, '2025-01-01'], since) === false, 'an unparseable date is not proof of age');
  ok(devpostPageDone(['2020-01-01'], '') === false, 'without since, age never stops it');
  const h = { id: 7, title: 'Hack Canada', url: 'https://hack-canada.devpost.com', submission_period_dates: 'Mar 06 - 08, 2026',
    displayed_location: { location: 'SPUR Innovation Centre' }, organization_name: 'Hack Canada', invite_only: false };
  const e = devpostEvent(h);
  ok(e && e.place === null && e.location_text === 'SPUR Innovation Centre', 'unplaced event kept, with its raw location', JSON.stringify(e));
  ok(e.start_date === '2026-03-06' && e.end_date === '2026-03-08', 'dates from the submission period');
  ok(devpostEvent({ ...h, invite_only: true }) === null, 'invite-only still dropped');
  ok(devpostEvent({ ...h, invite_only: true }, { inviteOnly: true })?.title === 'Hack Canada', 'invite-only kept when asked (past editions)');
  ok(devpostEvent({ ...h, displayed_location: { location: 'Online' } }) === null, 'online-only still dropped');
  ok(devpostEvent({ ...h, submission_period_dates: 'Mar 06 - Apr 30, 2026' }) === null, 'a window of weeks still dropped');
}

console.log('\ndevelopers.events window');
{
  ok(devEventWanted('2020-01-01', '2020-01-02') === false, 'default drops past events');
  ok(devEventWanted('2020-01-01', today()) === true, 'default keeps an event still running');
  ok(devEventWanted('2020-01-01', '', '2019-01-01') === true, 'since keeps past events after it');
  ok(devEventWanted('2018-12-31', '', '2019-01-01') === false, 'since drops events before it');
  ok(devEventWanted('2019-01-01', '', '2019-01-01') === true, 'since is inclusive');
}

console.log('\nReturning editions (returning.mjs)');
{
  for (const [title, core] of [['Hack Canada 2026', 'hack canada'], ['Hack Western 13', 'hack western'],
    ['Cal Hacks 13.0 ', 'cal hacks'], ['SwampHacks XII', 'swamphacks'], ['HackPrinceton Fall 2026', 'hackprinceton'],
    ['uOttaHack 9', 'uottahack'], ['Hack the North', 'hack the north'], ['11th Annual DevFest', 'annual devfest'],
    ['Columbia x Google', 'columbia x google'], ['Hack4Good', 'hack4good'], ['DC Hacks', 'dc hacks']]) {
    ok(coreName(title) === core, `coreName: ${JSON.stringify(title)} -> ${JSON.stringify(core)}`, coreName(title));
  }

  const NOW = '2026-10-22';
  // Hack Canada 2026 as Devpost's ended listing gave it: a venue, no city.
  const hc = { feed: 'devpost', feed_id: 'devpost:7', title: 'Hack Canada 2026', url: 'https://hack-canada.devpost.com/',
    start_date: '2026-03-06', end_date: '2026-03-08', place: null, location_text: 'SPUR Innovation Centre' };
  const toronto = { name: 'Hack Canada', city: 'Toronto', region: 'Ontario', country: 'Canada',
    url: 'https://hackcanada.org/', next_date: '2027-01-08', last_date: '2026-03-06', hand_checked: true };
  const others = [{ name: 'Hack the North', city: 'Waterloo', country: 'Canada', url: 'https://hackthenorth.com/', next_date: '2026-09-12', hand_checked: true }];
  ok(!isCovered(hc, coverageIndex(others, NOW)), 'Hack Canada 2026 (Waterloo, Devpost) not covered without a record of it');
  ok(isCovered(hc, coverageIndex([...others, toronto], NOW)), 'covered by a curated record in another city (Toronto)');
  ok(isCovered({ ...hc, title: 'HackCanada' }, coverageIndex([toronto], NOW)), 'names compared with spaces removed too');
  // The feed keeps last year's editions for a while, under the same name and link.
  const pastFeed = { name: 'Hack Canada 2026', city: 'Waterloo', country: 'Canada', url: 'https://hack-canada.devpost.com/',
    next_date: '2026-03-06', next_date_end: '2026-03-08', feed_source: 'devpost' };
  ok(!isCovered(hc, coverageIndex([pastFeed], NOW)), 'a past feed record (the same edition) does not cover');
  const { feed_source: _src, ...unflagged } = pastFeed;
  ok(!isCovered(hc, coverageIndex([unflagged], NOW)), 'script-collected is anything without hand_checked, feed_source or not');
  ok(isCovered(hc, coverageIndex([{ ...unflagged, hand_checked: true }], NOW)), 'a past hand-checked record covers, whatever its dates');
  ok(isCovered(hc, coverageIndex([{ ...pastFeed, name: 'Hack Canada 2027', next_date: '2027-01-08', next_date_end: '' }], NOW)),
    'an upcoming feed record covers');
  ok(isCovered({ ...hc, title: 'Something Else', url: 'https://www.hackcanada.org/2026' }, coverageIndex([toronto], NOW)),
    'same own host, www. ignored: covered');
  for (const [a, b] of [['https://hack-canada.devpost.com/', 'https://other.devpost.com/'], ['https://mlh.com/e/1', 'https://mlh.com/e/2'],
    ['https://lu.ma/a', 'https://lu.ma/b'], ['https://luma.com/a', 'https://luma.com/b'], ['https://www.eventbrite.ca/e/1', 'https://www.eventbrite.ca/e/2'],
    ['https://www.meetup.com/a/', 'https://www.meetup.com/b/'], ['https://github.com/a', 'https://github.com/b']]) {
    ok(!isCovered({ title: 'Alpha Hacks', url: a }, coverageIndex([{ name: 'Beta Conf', url: b, country: 'Canada' }], NOW)),
      `platform host never a match: ${new URL(a).hostname}`);
  }

  // A one-word generic core names no single event.
  const hacksRec = { name: 'Hacks', city: 'Boston', country: 'United States', url: 'https://hacks.example/', next_date: '2027-02-01' };
  ok(coreName('Winter Hacks 2026') === 'hacks' && genericCore('hacks') && genericCore('tech week') && !genericCore('hack canada'),
    'generic cores: "hacks", "tech week" (spaces ignored); "hack canada" is not');
  ok(!isCovered({ title: 'Winter Hacks 2026', url: 'https://winterhacks.example/' }, coverageIndex([{ ...hacksRec, name: 'Spring Hacks' }], NOW)),
    'a generic candidate ("Winter Hacks") is not covered by a generic record ("Spring Hacks") by name');
  ok(!isCovered({ title: 'Hacks', url: '' }, coverageIndex([hacksRec], NOW)), 'not even by an identical generic name');
  ok(!isCovered({ title: 'TechWeek 2026', url: '' }, coverageIndex([{ ...hacksRec, name: 'Tech Week' }], NOW)),
    'a squashed generic ("techweek") covers nothing by name either');
  ok(isCovered({ title: 'Winter Hacks 2026', url: 'https://www.hacks.example/2026' }, coverageIndex([hacksRec], NOW)),
    'a generic candidate is still covered by a shared own host');
  ok(!isCovered({ title: 'Hack Canada', url: '' }, coverageIndex([{ ...hacksRec, name: 'Hacks' }], NOW)) &&
    isCovered({ title: 'Hack Canada', url: '' }, coverageIndex([toronto, hacksRec], NOW)), 'a non-generic name is unaffected');
  const gen = decisions([{ pass: 'g', date: '2026-10-21', returning: [{ name: 'Winter Hacks 2025', verdict: 'rejected' }] }]);
  ok(!gen.has('hacks'), 'a verdict on a generic core settles nothing (it would settle every "… Hacks")');

  ok(usCaHint(hc), 'unplaced, but the title names Canada: kept');
  ok(!usCaHint({ title: 'Spur Hacks', location_text: 'SPUR Innovation Centre' }), 'unplaced with no hint: dropped');
  ok(usCaHint({ title: 'Spur Hacks', location_text: 'Main Campus, ON' }), 'a province code in the location: kept');
  ok(usCaHint({ title: 'Hacks of Ontario', location_text: '' }), 'a province name in the title: kept');
  ok(!usCaHint({ title: 'HACK IN STYLE', location_text: 'Lagos' }), 'a capitalised word in a title is no state code');

  const logs = [
    { pass: 'oct21-d1', date: '2026-10-21', returning: [{ name: 'Swamp Hacks', verdict: 'rejected', reason: 'x' },
      { name: 'Alpha Hacks', verdict: 'unresolved', reason: 'no site' }] },
    { pass: 'oct14-d1', date: '2026-10-14', returning: [{ name: 'Alpha Hacks 2026', verdict: 'unresolved', reason: 'x' },
      { name: 'Beta Hacks', verdict: 'exists', reason: 'x' }, { name: 'Gamma Hacks', verdict: 'added', reason: 'x' }] },
  ];
  const d = decisions(logs);
  ok(d.get('swamp hacks')?.decided && d.get('beta hacks')?.decided && d.get('gamma hacks')?.decided, 'rejected, exists and added settle a candidate');
  ok(!d.get('alpha hacks')?.decided && d.get('alpha hacks')?.last_tried === '2026-10-21', 'unresolved keeps it, with the last date tried');

  const place = (city, region, country) => ({ city, region, country, tz: '' });
  const ev = (feed, title, start, p, extra = {}) => ({ feed, feed_id: `${feed}:${title}`, title, url: '', start_date: start, end_date: '',
    place: p, location_text: p ? `${p.city}, ${p.region}` : '', ...extra });
  const { rows, counts } = returning({ now: NOW, records: others, logs, editions: {
    devpost: [hc, ev('devpost', 'Swamp Hacks XI', '2026-01-24', place('Gainesville', 'Florida', 'United States')),
      ev('devpost', 'Lost Hacks', '2026-02-01', null, { location_text: 'SPUR Innovation Centre' }),
      ev('devpost', 'Alpha Hacks', '2026-02-10', place('Austin', 'Texas', 'United States')),
      ev('devpost', 'Delta Hacks 2024', '2024-11-01', place('Hamilton', 'Ontario', 'Canada')),
      ev('devpost', 'Euro Hacks', '2026-05-01', place('Paris', 'Ile-de-France', 'France'))],
    mlh: [ev('mlh', 'Hack Canada', '2026-03-06', place('Waterloo', 'Ontario', 'Canada')),
      ev('mlh', 'Epsilon Hacks', '2025-11-14', place('Boston', 'Massachusetts', 'United States')),
      ev('mlh', 'Epsilon Hacks', '2025-04-25', place('Boston', 'Massachusetts', 'United States')),
      ev('mlh', 'Hack the North 2025', '2025-09-12', place('Waterloo', 'Ontario', 'Canada')),
      ev('mlh', 'Zeta Hacks', '2026-10-10', place('Boston', 'Massachusetts', 'United States')),
      ev('mlh', 'Eta Hacks', '2025-10-04', place('Boston', 'Massachusetts', 'United States'))],
  } });
  const hcRow = rows.find((r) => r.core === 'hack canada');
  ok(hcRow && hcRow.sources === 'devpost,mlh' && hcRow.section === 'placed' && hcRow.city === 'Waterloo',
    'one row per event, every source listed; on a tie the placed edition', JSON.stringify(hcRow));
  ok(rows.find((r) => r.core === 'epsilon hacks')?.last_start === '2025-11-14', 'the most recent edition kept');
  ok(!rows.some((r) => ['swamp hacks', 'hack the north', 'delta hacks', 'euro hacks', 'lost hacks'].includes(r.core)),
    'decided, covered, too old, abroad and unhinted all left out', rows.map((r) => r.core).join(','));
  ok(counts.decided === 1 && counts.covered === 1 && counts.outOfWindow === 1 && counts.notUsCa === 1 && counts.unplacedNoHint === 1,
    'each drop counted', JSON.stringify(counts));
  ok(rows.map((r) => r.core).join(',') === 'eta hacks,epsilon hacks,hack canada,zeta hacks,alpha hacks',
    'ordered by when the month comes round again (overdue first, last week’s last); tried after untried', rows.map((r) => r.core).join(','));
  ok(rows.find((r) => r.core === 'alpha hacks')?.last_tried === '2026-10-21', 'last_tried carried to the row');
  ok(toTsv(rows).split('\n')[0].split('\t').length === 13, 'thirteen TSV columns');
}

console.log('\niCal');
{
  const ics = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:a1', 'SUMMARY:Hack Night\\, Seattle',
    'DESCRIPTION:Line one\\nLine two with a long tail that is', ' folded onto the next line',
    'DTSTART;TZID=America/Los_Angeles:20261020T180000', 'LOCATION:Hyatt\\, 900 Bellevue Way NE\\, Bellevue\\, WA\\, 98004\\, United States',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const [v] = parseIcal(ics);
  ok(v.title === 'Hack Night, Seattle', 'escaped comma unescaped', v.title);
  ok(v.description.includes('tail that isfolded'), 'folded line rejoined');
  ok(localDate(v.start.instant, 'America/Los_Angeles') === '2026-10-20', 'TZID start kept on its local day');
  ok(fromText(v.location)?.city === 'Bellevue', 'place from LOCATION', fromText(v.location)?.city);
}

console.log('\nPlaces');
ok(fromText('Toronto, ON M5V 2T6, Canada')?.region === 'Ontario', 'Canadian postal code');
ok(fromParts({ city: 'SAN JOSE', region: 'CA', country: 'US' })?.city === 'San Jose', 'shouting city normalised');
ok(fromParts({ city: 'SAP Office — San Ramon', region: 'CA', country: 'US' })?.city === 'San Ramon', 'venue prefix dropped');
ok(fromParts({ city: 'San francisco', region: 'CA', country: 'US' })?.city === 'San Francisco', 'mixed case takes the curated spelling');
// oct11 audit: one source's "Québec City" split the city in two, and "Boston," made another.
ok(fromParts({ city: 'Québec City', region: 'QC', country: 'CA' })?.city === fromParts({ city: 'Quebec City', region: 'QC', country: 'CA' })?.city,
  'accents do not split a city', fromParts({ city: 'Québec City', region: 'QC', country: 'CA' })?.city);
ok(fromParts({ city: 'Boston,', region: 'MA', country: 'US' })?.city === 'Boston', 'trailing comma dropped');
ok(fromParts({ city: 'Boston, MA', region: 'MA', country: 'US' })?.city === 'Boston', 'state named in the city field dropped, comma too');

console.log('\nVenues standing in for cities (free-text sources)');
for (const [city, venue] of [['iCode Shrewbury', true], ['Princeton High School', true], ['Tennessee', true],
  ['Pleasanton', false], ['Asbury Park', false], ['New York', false], ['Washington', false]]) {
  ok(looksLikeVenue({ city, country: 'United States' }) === venue, `${city}: ${venue ? 'not a place' : 'a city'}`);
}

console.log('\nTech check');
{
  const L = loadLists();
  const j = (e, ctx = {}) => judge({ title: '', description: '', calendarDescription: '', hosts: [], ...e }, { lists: L, ...ctx });
  const board = j({ title: 'Wine Tasting' }, { sourceIsTech: true });
  ok(board.keep && board.by === 'board', 'a tech board keeps any title', JSON.stringify(board));
  const marked = j({ title: 'Founders Poker Night' }, { organiserIsTech: true });
  ok(marked.keep && marked.by === 'organiser', 'an organiser marked tech keeps any title', JSON.stringify(marked));
  // Hint + non-tech is sent on to the AI tech pass, not dropped (maintainer, 2026-11-30): a
  // startup's run club and a yoga studio's class read alike to a word list.
  const unmarked = j({ title: 'Founders Poker Night' });
  ok(unmarked.keep && !unmarked.undecided && unmarked.by === 'title' && unmarked.mixed,
    'the same title from anyone else: hint + non-tech is kept for the AI pass', JSON.stringify(unmarked));
  ok(countKey(unmarked) === 'title_mixed', 'hint + non-tech has its own count', countKey(unmarked));
  const pureNon = j({ title: 'Donation Yoga Class' });
  ok(!pureNon.keep && pureNon.by === 'title' && countKey(pureNon) === 'dropped_title', 'non-tech with no tech word: dropped', JSON.stringify(pureNon));
  const ctxMixed = j({ title: 'Keychain Party', description: 'founders and yoga' });
  ok(ctxMixed.keep && ctxMixed.by === 'context' && ctxMixed.mixed && countKey(ctxMixed) === 'context_mixed',
    'no term in the title, hint + non-tech context: kept for the AI pass', JSON.stringify(ctxMixed));
  // The plan's fixture was 'Runtime by Modal', but "modal" is a hint in the v2 lists; 'Runtime' has no term.
  const modal = j({ title: 'Runtime', calendarDescription: 'AI infrastructure that developers love' });
  ok(modal.keep && modal.by === 'context' && !modal.undecided, 'a title with no term is decided by its context', JSON.stringify(modal));
  const none = j({ title: 'Keychain Party' });
  ok(none.keep && none.undecided && none.by === 'none', 'no term anywhere: kept, undecided', JSON.stringify(none));
  const ctxDrop = j({ title: 'Keychain Party', description: 'yoga and wine tasting' });
  ok(!ctxDrop.keep && ctxDrop.by === 'context', 'no term in the title, non-tech context: dropped', JSON.stringify(ctxDrop));
  const titleWins = j({ title: 'AI Night', description: 'yoga yoga' });
  ok(titleWins.keep && titleWins.by === 'title', 'a title verdict is never overridden by its context', JSON.stringify(titleWins));
  const named = j({ title: 'Founders Yoga Morning' });
  ok(named.reason === 'title: hint founders + non-tech yoga', 'the reason names the terms', named.reason);
  ok(j({ title: 'CISO talk, Boston, Mass.' }).keep, 'Boston, Mass. is a state, not a Mass');
}

console.log('\nGuild.host');
{
  // Trimmed from the real /api/next/events/upcoming payload (oct22): the venue is
  // coordinates only, and an online event has no venue at all.
  const cities = [{ city: 'Toronto', region: 'Ontario', country: 'Canada', lat: 43.6532, lng: -79.3832 },
    { city: 'Columbus', region: 'Ohio', country: 'United States', lat: 39.9612, lng: -82.9988 }];
  const node = (o) => ({ slug: 'vtxfsz', fullUrl: 'https://guild.host/events/technology-walk-brampton-vtxfsz', name: 'Technology Walk Brampton',
    description: 'An educational, guided tour.\n\nCivicTechBrampton is hosting a walk.', startAt: '2026-10-22T22:00:00+00:00',
    endAt: '2026-10-23T00:30:00+00:00', timeZone: 'America/Toronto', visibility: 'LISTED', hasVenue: true,
    owner: { name: 'Civic Tech Brampton' }, venue: { address: { location: { geojson: { type: 'Point', coordinates: [-79.7597488, 43.6862613] } } } }, ...o });
  const at = (lon, lat) => ({ address: { location: { geojson: { coordinates: [lon, lat] } } } });
  const walk = guildEvent(node(), cities);
  ok(walk?.place?.city === 'Toronto' && walk.place.country === 'Canada', 'coordinates resolve to the nearest followed city', walk?.place?.city);
  ok(walk?.feed_id === 'guild:vtxfsz' && walk.organiser.name === 'Civic Tech Brampton', 'id from the slug, organiser is the group');
  ok(walk?.start_date === '2026-10-22' && walk.end_date === '', "same local day: no end date");
  ok(walk?.description === 'An educational, guided tour. CivicTechBrampton is hosting a walk.', 'description flattened to one line');
  const late = guildEvent(node({ startAt: '2026-10-23T01:00:00+00:00', endAt: '2026-10-23T03:00:00+00:00' }), cities);
  ok(late?.start_date === '2026-10-22', 'an evening start falls on its local day, not the UTC one', late?.start_date);
  ok(guildEvent(node({ venue: null, hasVenue: false }), cities) === null, 'no venue: online, skipped');
  ok(guildEvent(node({ venue: at(-0.0916051, 51.5206763), timeZone: 'Europe/London' }), cities) === null, 'London skipped');
  const far = guildEvent(node({ venue: at(-100.3, 41.1) }), cities);
  ok(far && far.place === null, 'North America but near no followed city: unplaced, left to the place overrides');
  ok(guildEvent(node({ visibility: 'UNLISTED' }), cities) === null, 'unlisted event skipped');
  // Windsor, ON is 2 km from Detroit: the zone must keep it out of the US.
  const detroit = { city: 'Detroit', region: 'Michigan', country: 'United States', lat: 42.3314, lng: -83.0458 };
  const windsor = guildEvent(node({ venue: at(-83.0364, 42.3149), timeZone: 'America/Toronto' }), [...cities, detroit]);
  ok(windsor && windsor.place === null, 'Windsor, ON is not placed in Detroit (zone says Canada)');
  const det = guildEvent(node({ venue: at(-83.0458, 42.3314), timeZone: 'America/Detroit' }), [...cities, detroit]);
  ok(det?.place?.city === 'Detroit' && det.place.country === 'United States', 'a Detroit event is still placed in Detroit');
  const montreal = { city: 'Montreal', region: 'Quebec', country: 'Canada', lat: 45.5019, lng: -73.5674 };
  const mtl = guildEvent(node({ venue: at(-73.5674, 45.5019), timeZone: 'America/Montreal' }), [...cities, montreal]);
  ok(mtl?.place?.country === 'Canada' && mtl.place.city, 'an America/Montreal (legacy alias) event is placed', mtl?.place?.city);
  const utc = guildEvent(node({ timeZone: 'Etc/UTC' }), cities);
  ok(utc?.place?.city === 'Toronto', 'a zone naming no country (Etc/UTC) falls back to distance', utc?.place?.city);
  // Tijuana is ~25 km from downtown San Diego, inside NEAR_KM: its zone must keep it out.
  const sd = { city: 'San Diego', region: 'California', country: 'United States', lat: 32.7157, lng: -117.1611 };
  const tj = guildEvent(node({ venue: at(-117.0382, 32.5149), timeZone: 'America/Tijuana' }), [...cities, sd]);
  ok(tj && tj.place === null, 'a Tijuana event (America/Tijuana) is not placed in San Diego', tj?.place?.city);
  const sdx = guildEvent(node({ venue: at(-117.1611, 32.7157), timeZone: 'America/Los_Angeles' }), [...cities, sd]);
  ok(sdx?.place?.city === 'San Diego', 'a San Diego event is still placed in San Diego');
  ok(guildEvent(node({ venue: at(-117.0382, 32.5149), timeZone: 'Mexico/BajaNorte' }), [...cities, sd])?.place === null, 'a Mexico/* alias zone is foreign too');
  ok(!('type' in walk), 'no type from the adapter: the title decides');
  ok(typeOf(guildEvent(node({ name: 'Civic Hackathon Brampton' }), cities)) === 'hackathon', 'a "Hackathon" title from Guild.host is typed hackathon');
  ok(typeOf(walk) === 'meetup', 'a plain Guild.host title is still a meetup');
}

console.log('\nLocalist');
{
  // Trimmed from the real events.stanford.edu/api/2/events?keyword=entrepreneurship
  // payload (oct22). One row per instance: the recurring hackathon is three rows.
  const geo = { latitude: '37.42816', longitude: '-122.175935', street: '473 Via Ortega', city: 'Stanford', state: 'CA', country: 'US', zip: '94305' };
  const inst = (start, end = null) => [{ event_instance: { start, end, all_day: !end } }];
  const ev = (o) => ({ event: { id: 53922734404263, title: 'Big Earth Hackathon: Wildland Fire Challenge', url: 'https://www.stanfordbigearthhackathon.com/',
    localist_url: 'https://events.stanford.edu/event/big-earth-hackathon-wildland-fire-challenge', experience: 'inperson', status: 'live', private: false,
    free: false, location_name: 'Y2E2 Building', address: '473 Via Ortega, Stanford, CA 94305', geo, description_text: 'Big Earth   Hackathon\n\nbridges the gap.',
    departments: [{ id: 42863165257059, name: 'Sustainability Accelerator' }], event_instances: inst('2026-10-26T00:00:00-07:00'), ...o } });
  const h = { host: 'events.stanford.edu', name: 'Stanford University' };
  const e = localistEvent(ev().event, h);
  ok(e?.feed_id === 'localist:events.stanford.edu:53922734404263' && e.start_date === '2026-10-26', 'id carries the host; date read off the local string', e?.start_date);
  ok(e?.place?.city === 'Stanford' && e.place.region === 'California' && e.place.country === 'United States', 'place from geo parts', e?.place?.city);
  ok(e?.organiser.name === 'Sustainability Accelerator' && e.venue === 'Y2E2 Building' && e.cost === 'varies' && e.online === false, 'department is the organiser; venue kept');
  ok(e?.description === 'Big Earth Hackathon bridges the gap.', 'description flattened');
  ok(e && !('type' in e) && typeOf(e) === 'hackathon', 'no type from the adapter: a Stanford "Hackathon" is typed hackathon, not meetup', e && typeOf(e));
  ok(e?.url === 'https://events.stanford.edu/event/big-earth-hackathon-wildland-fire-challenge', 'the calendar page is the url');
  const late = localistEvent(ev({ event_instances: inst('2026-10-26T19:00:00-07:00', '2026-10-27T01:00:00-07:00') }).event, h);
  ok(late?.start_date === '2026-10-26' && late.end_date === '2026-10-27', 'an evening start stays on its local day', late?.start_date);
  const noGeo = localistEvent(ev({ geo: null, address: '475 Via Ortega, Stanford, CA 94305, United States' }).event, h);
  ok(noGeo?.place?.city === 'Stanford', 'no geo: place from the address text');
  const bare = localistEvent(ev({ geo: { city: null }, address: '', location_name: 'Sloan Mathematics Center' }).event, h);
  ok(bare && bare.place === null, 'no address at all: unplaced, left to the place overrides');
  ok(localistEvent(ev({ experience: 'hybrid' }).event, h)?.place?.city === 'Stanford', 'hybrid kept: it has a physical room');
  ok(localistPageDone({ current: 1, size: 100, total: 1, total_items: 13, next_page: null }), 'a one-page listing is done');
  ok(!localistPageDone({ current: 1, size: 100, total: 3, total_items: 250, next_page: 2 }), 'next_page set: read on');
  ok(!localistPageDone({ current: 1, size: 100, total: 3 }), 'no next_page key but current < total: read on');
  ok(localistPageDone({ current: 3, size: 100, total: 3, next_page: null }) && localistPageDone(undefined), 'last page, or no page object: done');
  ok(localistEvent(ev({ experience: 'online' }).event, h) === null, 'online skipped');
  ok(localistEvent(ev({ private: true }).event, h) === null, 'private skipped');
  ok(localistEvent(ev({ status: 'pending' }).event, h) === null, 'not live skipped');
  ok(localistEvent(ev({ event_instances: [] }).event, h) === null, 'no instance skipped');
  // Dedupe: three rows of one event (and the same rows again for a second keyword), plus another event.
  const rows = [ev({ event_instances: inst('2026-11-02T00:00:00-08:00') }), ev(), ev({ event_instances: inst('2026-11-04T00:00:00-08:00') }),
    ev({ id: 53985696802248, title: 'STVP Observation Lab X Accel' })];
  const byId = new Map();
  localistMerge(byId, rows, h);
  localistMerge(byId, rows, h);
  const kept = [...byId.values()];
  ok(kept.length === 2, 'rows collapse to one event per id, across keywords', String(kept.length));
  ok(kept.find((x) => x.feed_id.endsWith(':53922734404263'))?.start_date === '2026-10-26', 'a recurrence is dated at its next instance, not the order it arrived in');
}

console.log('\nBevy');
{
  // Trimmed from the real gdg.community.dev payloads (oct22): the sitemap index,
  // sitemap-events-2026-11.xml, /chapters/ and two event pages' JSON-LD.
  const day = '2026-10-22';
  const index = '<sitemapindex><sitemap><loc>https://gdg.community.dev/sitemap-chapters.xml</loc></sitemap>' +
    '<sitemap><loc>https://gdg.community.dev/sitemap-events-2015-05.xml</loc><lastmod>2026-05-06T12:18:04+00:00</lastmod></sitemap>' +
    '<sitemap><loc>https://gdg.community.dev/sitemap-events-2026-09.xml</loc><lastmod>2026-10-21T16:54:40.867207+00:00</lastmod></sitemap>' +
    '<sitemap><loc>https://gdg.community.dev/sitemap-events-2026-10.xml</loc><lastmod>2026-10-22T05:16:23.989165+00:00</lastmod></sitemap>' +
    '<sitemap><loc>https://gdg.community.dev/sitemap-events-2026-11.xml</loc><lastmod>2026-10-22T05:22:39.860068+00:00</lastmod></sitemap>' +
    '<sitemap><loc>https://gdg.community.dev/sitemap-events-2026-11.xml?p=2</loc></sitemap>' +
    '<sitemap><loc>https://gdg.community.dev/sitemap-posts-2026-10.xml</loc></sitemap></sitemapindex>';
  const months = bevyMonths(index, day);
  ok(months.length === 3 && months[0].endsWith('2026-10.xml') && months[2].endsWith('2026-11.xml?p=2'),
    'month sitemaps: this month on, paged ones too; past months and posts skipped', months.join(' '));
  const U = (s) => `https://gdg.community.dev/events/details/google-${s}/`;
  const xml = '<urlset>' + ['gdg-seattle-presents-devfest-seattle-2026', 'gdg-jakarta-presents-devfest-jakarta-2026',
    'gdg-san-francisco-de-campeche-presents-devfest-campeche-2026', 'gdg-baltimore-presents-small-business-ai-clinic-prompting-amp-automation-lab-virtual-2026-11-05',
    'gdg-montreal-presents-devfest-mtl-26', 'gdg-baltimore-presents-small-business-ai-clinic-prompting-amp-automation-lab-virtual-2026-10-08']
    .map((s) => `<url><loc>${U(s)}</loc><lastmod>2026-10-15</lastmod><changefreq>daily</changefreq><priority>0.7</priority></url>`).join('') + '</urlset>';
  const urls = bevySitemapEvents(xml);
  ok(urls.length === 6, 'event URLs read from a month sitemap', String(urls.length));
  const chapters = bevyChapters(`<script>\n        var localChapters = ${JSON.stringify([
    { url: 'https://gdg.community.dev/gdg-baltimore/', city: 'Baltimore, MD', city_name: 'Baltimore', country: 'United States of America' },
    { url: 'https://gdg.community.dev/gdg-jakarta/', city: 'Jakarta, Jakarta', city_name: 'Jakarta', country: 'Indonesia' },
    { url: 'https://gdg.community.dev/gdg-montreal/', city: 'Montreal, QC', city_name: 'Montreal', country: 'Canada' },
    { url: 'https://gdg.community.dev/gdg-san-francisco/', city: 'San Francisco, CA', city_name: 'San Francisco', country: 'United States of America' },
    { url: 'https://gdg.community.dev/gdg-san-francisco-de-campeche/', city: 'Campeche, Campeche', city_name: 'Campeche', country: 'Mexico' },
    { url: 'https://gdg.community.dev/gdg-seattle/', city: 'Seattle, WA', city_name: 'Seattle', country: 'United States of America' }])};\n    </script>`);
  ok(chapters?.get('gdg-seattle') === 'United States of America' && chapters.size === 6, 'chapter map from the inline localChapters array');
  ok(bevyChapters('<html>no chapters here</html>') === null, 'no localChapters array: null, so the caller throws');
  ok(bevyChapterOf(U('gdg-san-francisco-de-campeche-presents-devfest-campeche-2026'), chapters) === 'gdg-san-francisco-de-campeche',
    'longest chapter slug wins: Campeche (Mexico) is not GDG San Francisco');
  ok(bevyChapterOf(U('gdg-nowhere-presents-x'), chapters) === '' && bevyChapterOf('https://gdg.community.dev/events/details/no-marker/', chapters) === '',
    'unknown chapter or no "-presents-": no chapter');
  const tb = new Map([['boston-ma', 'United States of America'], ['salesforce-admin-group-boston-united-states', 'United States of America']]);
  ok(bevyChapterOf('https://trailblazercommunitygroups.com/events/details/salesforce-salesforce-admin-group-boston-united-states-presents-x/', tb) ===
    'salesforce-admin-group-boston-united-states', 'Trailblazer: the site prefix is not part of the chapter');
  ok(bevyPastByUrl(U('gdg-baltimore-presents-lab-virtual-2026-10-08'), day) && !bevyPastByUrl(U('gdg-baltimore-presents-lab-virtual-2026-11-05'), day),
    'a date in the slug says past or not');
  ok(!bevyPastByUrl(U('gdg-seattle-presents-devfest-seattle-2026'), day) && !bevyPastByUrl(U('gdg-x-presents-2026-10-01-to-2026-11-30'), day),
    'no date, or a range still running: not judged past');
  const p = bevyPlan(urls, chapters, day);
  ok(p.wanted.length === 3 && p.wanted.every((w) => /seattle|montreal|baltimore-.*2026-11-05/.test(w.url)),
    'plan: US and Canadian chapters only, past slug skipped', p.wanted.map((w) => w.url.split('google-')[1]).join(' '));
  ok(p.considered === 5 && p.unmatched === 0 && p.wanted.find((w) => /montreal/.test(w.url))?.country === 'Canada',
    'plan: counts what it considered; chapter country carried as a hint');
  ok(bevyPlan(urls, null, day).wanted.length === 5, 'a site without a chapter map: every upcoming page is read');
  ok(!bevyTooMany(2, 102) && bevyTooMany(30, 100) && !bevyTooMany(3, 5), 'Trailblazer\'s 2 of 102 unknown chapters is healthy; 30% is a changed format; tiny counts never trip it');

  const site = { host: 'gdg.community.dev', name: 'Google Developer Groups', tech: true };
  const seattle = {
    '@context': 'https://schema.org', '@type': 'Event', name: 'DevFest Seattle 2026',
    startDate: '2026-11-07T09:00:00-08:00', endDate: '2026-11-07T16:00:00-08:00',
    description: 'Join us on November 7, 2026, for DevFest Seattle!',
    organizer: { '@type': 'Organization', name: 'Google Developer Groups', url: 'https://gdg.community.dev' },
    location: { '@type': 'Place', name: 'SURF Incubator', address: { '@type': 'PostalAddress', streetAddress: '999 3rd Avenue',
      addressLocality: 'Seattle', postalCode: '98104', addressRegion: 'WA', addressCountry: 'US' } },
    eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    offers: { '@type': 'Offer', url: U('gdg-seattle-presents-devfest-seattle-2026'), price: 0 },
  };
  const page = (ld, chapter = 'GDG Seattle') => `<html><script type="application/ld+json">${JSON.stringify(ld)}</script>` +
    `<div>${'x'.repeat(5000)}</div><script>{"chapter_title":"${chapter}","audience_type":"IN_PERSON"}</script></html>`;
  const at = { url: U('gdg-seattle-presents-devfest-seattle-2026'), country: 'United States' };
  const whole = page(seattle);
  const trimmed = bevyTrim(whole);
  ok(trimmed.length < 1500 && trimmed.includes('"chapter_title":"GDG Seattle"'), 'page trimmed to JSON-LD and chapter title before caching', String(trimmed.length));
  const e = bevyEvent(trimmed, at, site);
  ok(JSON.stringify(e) === JSON.stringify(bevyEvent(whole, at, site)), 'a trimmed page reads exactly like the whole one');
  ok(e?.feed_id === 'bevy:gdg.community.dev:google-gdg-seattle-presents-devfest-seattle-2026' && e.start_date === '2026-11-07' && e.end_date === '',
    'id from host and slug; same-day end left blank');
  ok(e?.place?.city === 'Seattle' && e.place.region === 'Washington' && e.venue === 'SURF Incubator', 'place from the PostalAddress');
  ok(e?.organiser.name === 'GDG Seattle' && e.cost === 'free' && e.sourceIsTech === true && e.online === false, 'chapter is the organiser; price 0 is free; tech per site');
  ok(bevyEvent(page(seattle), at, { ...site, tech: false })?.sourceIsTech === false, 'a judged site (Startup Grind) passes sourceIsTech: false');
  ok(!('type' in e) && typeOf(bevyEvent(page({ ...seattle, name: 'GDG Seattle Hackathon 2026' }), at, site)) === 'hackathon',
    'no type from Bevy either: a "Hackathon" title is typed hackathon');
  const late = bevyEvent(page({ ...seattle, startDate: '2026-11-07T19:00:00-08:00', endDate: '2026-11-08T01:00:00-08:00' }), at, site);
  ok(late?.start_date === '2026-11-07' && late.end_date === '2026-11-08', 'evening start stays on its local day');
  ok(!bevyNotEnded({ start_date: '2026-10-08', end_date: '' }, day) && bevyNotEnded({ start_date: '2026-10-21', end_date: '2026-10-23' }, day) &&
    bevyNotEnded({ start_date: day, end_date: '' }, day), 'ended events are not returned (history holds them); a running one is');
  // The real virtual page (GDG Baltimore, 2026-11-05): VirtualLocation, Online mode.
  const virtual = { '@type': 'Event', name: 'Small Business AI Clinic: Prompting &amp; Automation Lab (Virtual)', startDate: '2026-11-05T12:00:00-05:00',
    location: { '@type': 'VirtualLocation', url: 'https://gdg.community.dev/e/m8w7ug/' }, eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode' };
  ok(bevyEvent(page(virtual, 'GDG Baltimore'), at, site) === null, 'online skipped');
  ok(bevyEvent(page({ ...virtual, eventAttendanceMode: undefined }), at, site) === null, 'a VirtualLocation alone, no mode: online, skipped');
  const mixed = bevyEvent(page({ ...seattle, name: 'Build &amp; Learn', eventAttendanceMode: 'https://schema.org/MixedEventAttendanceMode',
    location: [{ '@type': 'VirtualLocation', url: 'https://x' }, seattle.location] }), at, site);
  ok(mixed?.place?.city === 'Seattle' && mixed.title === 'Build & Learn', 'hybrid kept, its Place found among the locations; entities decoded');
  ok(bevyEvent(page({ ...seattle, eventStatus: 'https://schema.org/EventCancelled' }), at, site) === null, 'cancelled skipped');
  const mx = { '@type': 'Place', name: 'Hotel', address: { addressLocality: 'Tijuana', addressRegion: 'BC', addressCountry: 'MX' } };
  ok(bevyEvent(page({ ...seattle, location: mx }), at, site) === null, 'a US chapter\'s event in Mexico is dropped, not placed');
  const noCountry = { ...mx, address: { addressLocality: 'Tijuana', addressRegion: 'BC' } };
  const tj = bevyEvent(page({ ...seattle, location: noCountry }), at, site);
  ok(tj && tj.place === null, 'no country in the address and BC with a US chapter: not put in British Columbia');
  const van = bevyEvent(page({ ...seattle, location: { ...noCountry, address: { addressLocality: 'Vancouver', addressRegion: 'BC' } } }),
    { ...at, country: 'Canada' }, site);
  ok(van?.place?.city === 'Vancouver' && van.place.country === 'Canada', 'no country in the address: the chapter\'s is the hint');
  ok(bevyEvent('<html>maintenance</html>', at, site) === undefined, 'no JSON-LD Event: undefined, counted by the caller');
  ok(bevyTrim('<html>maintenance</html>').length > 0 && bevyEvent(bevyTrim('<html>maintenance</html>'), at, site) === undefined,
    'a page with no JSON-LD trims to a non-empty body, so it is counted, not failed as empty');
  // Real addresses from the live sample (oct22): addressCountry is "US" wherever the venue is.
  const addr = (o) => ({ '@type': 'PostalAddress', addressCountry: 'US', ...o });
  const ev = (startDate, address) => ({ ...seattle, startDate, endDate: undefined, location: { '@type': 'Place', name: 'Venue', address } });
  const cncf = { url: U('cncf-kcd-uk-presents-x'), country: '' };
  ok(bevyEvent(page(ev('2026-10-19T08:30:00+01:00', addr({ streetAddress: '18 Holyrood Park Road', addressLocality: 'Edinburgh',
    postalCode: 'EH16 5AY', addressRegion: 'England' }))), cncf, site) === null, 'KCD UK: "US" in the address, +01:00 on the clock: dropped');
  ok(bevyEvent(page(ev('2026-12-09T09:00:00+01:00', addr({ addressLocality: 'Meyrin', postalCode: '1217', addressRegion: 'GE' }))), cncf, site) === null,
    'KCD at CERN: region "GE" is not taken for a US state, the clock rules it out');
  const gran = bevyEvent(page(ev('2026-11-04T16:30:00-07:00', addr({ streetAddress: '1461 Granville St', addressLocality: 'Vancouver',
    postalCode: 'V6Z 0E5', addressRegion: 'BC' }))), { url: U('x-presents-y'), country: 'Canada' }, site);
  ok(gran?.place?.city === 'Vancouver' && gran.place.country === 'Canada', 'Vancouver venue typed "US": the chapter\'s Canada wins, an hour off allowed');
  const cam = bevyEvent(page(ev('2027-10-22T17:30:00-04:00', addr({ streetAddress: 'Broadway 5th floor, Cambridge, MA 02142', addressLocality: 'Boston',
    postalCode: '02142', addressRegion: 'FL' }))), at, site);
  ok(cam?.place?.city === 'Cambridge' && cam.place.region === 'Massachusetts', 'a full street address beats a wrong region picker (FL)', cam?.place?.region);
  const off = bevyEvent(page(ev('2026-11-07T09:00:00-05:00', seattle.location.address)), at, site);
  ok(off && off.place === null, 'Seattle address on an Eastern clock: three hours off, left unplaced');
  const pan = bevyEvent(page(ev('2027-01-22T08:00:00-05:00', addr({ addressLocality: 'Panamá', addressRegion: 'Panamá Province' }))), cncf, site);
  ok(pan && pan.place === null, 'KCD Panama: a North American clock but no US/Canada region: unplaced');
  // Review round 1: Latin American state codes that are also US ones, on CNCF (no chapter hint).
  const unplaced = (startDate, address, w = cncf) => { const x = bevyEvent(page(ev(startDate, address)), w, site); return !!x && x.place === null; };
  ok(unplaced('2026-07-15T09:00:00-03:00', addr({ addressLocality: 'Florianópolis', addressRegion: 'SC' })), 'Florianópolis/SC, -03:00: not South Carolina');
  ok(unplaced('2026-06-15T09:00:00-03:00', addr({ addressLocality: 'Belém', addressRegion: 'PA' })), 'Belém/PA: not Pennsylvania');
  ok(unplaced('2026-06-15T09:00:00-04:00', addr({ addressLocality: 'Campo Grande', addressRegion: 'MS' })), 'Campo Grande/MS, -04:00: not Mississippi');
  ok(unplaced('2026-11-15T09:00:00-05:00', addr({ addressLocality: 'Bogotá', addressRegion: 'DC' })), 'Bogotá/DC, -05:00 (the zone matches): not District of Columbia');
  ok(unplaced('2026-07-15T09:00:00', addr({ addressLocality: 'Florianópolis', addressRegion: 'SC' })), 'no offset on the start time: the known-city rule still applies');
  ok(unplaced('2026-07-15T09:00:00Z', addr({ addressLocality: 'Florianópolis', addressRegion: 'SC' })), 'a Z (UTC) start time: no clock check, still not South Carolina');
  ok(unplaced('2026-07-15T09:00:00-03:00', 'Rua Bocaiúva 2468, Florianópolis, SC'), 'a plain-text address goes through the same guard');
  ok(unplaced('2026-07-15T09:00:00-03:00', addr({ addressLocality: 'Columbia', addressRegion: 'SC' }), { ...cncf, country: 'United States' }),
    'no US state is on -03:00: refused even with a US chapter');
  const miami = bevyEvent(page(ev('2026-12-11T09:00:00-05:00', addr({ addressLocality: 'Miami', addressRegion: 'FL' }))), cncf, site);
  ok(miami?.place?.city === 'Miami' && miami.place.region === 'Florida', 'KCD Florida (CNCF, no hint) in a known city: still placed');
  const hfx = bevyEvent(page(ev('2026-09-15T18:00:00-03:00', addr({ addressLocality: 'Halifax', addressRegion: 'NS', addressCountry: 'CA' }))), cncf, site);
  ok(hfx?.place?.city === 'Halifax' && hfx.place.country === 'Canada', 'Atlantic Canada on -03:00 (ADT): still placed in Canada');
  const hfx2 = bevyEvent(page(ev('2026-09-15T18:00:00-03:00', addr({ addressLocality: 'Halifax', addressRegion: 'NS' }))), cncf, site);
  ok(hfx2?.place?.city === 'Halifax', 'Halifax with "US"-default country and no hint: a known city, placed');

  // Not read on a daily run: the runner never calls bevy without --discover,
  // so 'bevy' is not in seenSources and its events are carried, not taken down.
  const rec = { feed_id: 'bevy:gdg.community.dev:x', feed_via: 'bevy', next_date: '2026-11-07' };
  const daily = new Set(['mlh', 'devpost', 'confstech', 'devevents', 'hackclub', 'guild', 'localist', 'luma:Seattle']);
  ok(!takenDown(rec, daily), 'daily run: bevy not read, its upcoming events kept');
  ok(takenDown(rec, new Set([...daily, 'bevy'])), 'weekly run read bevy in full: an event missing from it was taken down');
  ok(!takenDown({ ...rec, feed_via: '' }, new Set(['bevy'])), 'no feed_via (a discovery hit): never taken down');
  // MLH, Devpost and confs.tech return an empty list when their request fails.
  const held = [{ feed_via: 'mlh', next_date: '2027-01-01' }, { feed_via: 'mlh', next_date: '2027-02-01' }];
  ok(!emptyReadVouches('mlh', 0, held), 'an empty read of a source that held events proves nothing: not counted as read');
  ok(emptyReadVouches('mlh', 3, held) && emptyReadVouches('mlh', 0, []), 'a read with events, or of a source that held none, counts');
  ok(!emptyReadVouches('luma-area:Toronto', 0, [{ feed_via: 'luma-area:Toronto' }]), 'an empty city search of a city that held events proves nothing either');
  // Review finding 4: a source whose held events have all passed (Databricks after its last tour stop) is not failing when it lists none.
  ok(emptyReadVouches('databricks', 0, [{ feed_via: 'databricks', next_date: '2026-01-02' }]), 'an empty read of a source holding only past events counts as read');
}

console.log('\nLuma category sweeps');
{
  // A listing entry as Luma sends it, and a stand-in for getJSON: pages keyed by category and area.
  const entry = (id, extra = {}) => ({ event: { api_id: id, name: `Night ${id}`, url: id, start_at: '2027-01-10T18:00:00Z',
    timezone: 'America/Regina', location_type: 'offline', geo_address_info: { city: 'Saskatoon', region: 'Saskatchewan', country: 'Canada' }, ...extra },
  calendar: { api_id: `cal-${id}`, name: 'Prairie Devs' } });
  const reader = (pages) => {
    const calls = [];
    const read = async (url) => {
      const q = new URL(url).searchParams;
      calls.push(q);
      const area = AREAS.findIndex((a) => ['north', 'south', 'east', 'west'].every((k) => Number(q.get(k)) === a[k]));
      const hit = pages[`${q.get('slug')}/${area}${q.get('pagination_cursor') ? `/${q.get('pagination_cursor')}` : ''}`];
      if (typeof hit === 'number') return { ok: false, status: hit, data: null };
      return { ok: true, status: 200, data: hit || { entries: [], has_more: false } };
    };
    return { calls, read };
  };

  const covered = (lat, lng) => AREAS.some((a) => lat <= a.north && lat >= a.south && lng <= a.east && lng >= a.west);
  ok(covered(47.56, -52.71) && covered(21.31, -157.86) && covered(61.22, -149.9) && covered(25.76, -80.19) && covered(52.13, -106.67) && covered(43.46, -80.52),
    'the areas cover St. John\'s, Honolulu, Anchorage, Miami, Saskatoon and Waterloo');

  const all = reader({ 'tech/0': { entries: [entry('evt-a')], has_more: true, next_cursor: 'p2' }, 'tech/0/p2': { entries: [entry('evt-b')], has_more: false },
    'ai/3': { entries: [entry('evt-c')], has_more: false } });
  const swept = await sweepCategories(new Set(), all.read);
  ok(all.calls.length === CATEGORIES.length * AREAS.length + 1, 'every category is read over every area, to the last page', `${all.calls.length}`);
  ok(swept.events.map((e) => e.feed_id).join() === 'luma:evt-a,luma:evt-b,luma:evt-c', 'its events are returned', swept.events.map((e) => e.feed_id).join());
  ok(swept.events[0]?.place?.city === 'Saskatoon' && swept.events[0].organiser.name === 'Prairie Devs', 'shaped like a city search\'s events');
  ok(!swept.failures.length, 'a clean sweep reports no failure');

  // The areas overlap, categories share events, and the city search has read some already.
  const twice = reader({ 'tech/0': { entries: [entry('evt-city'), entry('evt-x')] }, 'tech/1': { entries: [entry('evt-x')] }, 'ai/0': { entries: [entry('evt-x'), entry('evt-y')] } });
  const once = await sweepCategories(new Set(['luma:evt-city']), twice.read);
  ok(once.events.map((e) => e.feed_id).join() === 'luma:evt-x,luma:evt-y', 'an event the city search already read, or in two areas or categories, comes once',
    once.events.map((e) => e.feed_id).join());
  ok(JSON.stringify(once.counts) === JSON.stringify({ tech: { read: 2, added: 1 }, ai: { read: 2, added: 1 }, crypto: { read: 0, added: 0 } }),
    'counts: events read in each category, and how many were new', JSON.stringify(once.counts));

  const online = await sweepCategories(new Set(), reader({ 'tech/0': { entries: [entry('evt-o', { location_type: 'online' })] } }).read);
  ok(!online.events.length, 'online events are left out, as in the city search');

  const broken = await sweepCategories(new Set(), reader({ 'tech/0': 429, 'tech/1': { entries: [entry('evt-ok')] },
    'ai/2': { entries: [entry('evt-p1')], has_more: true, next_cursor: 'p2' }, 'ai/2/p2': 503 }).read);
  ok(broken.events.map((e) => e.feed_id).join() === 'luma:evt-ok,luma:evt-p1', 'one area failing does not lose the others, nor the pages already read');
  ok(broken.failures.length === 2 && /tech.*429/.test(broken.failures[0]) && /ai.*503/.test(broken.failures[1]), 'and each failure is reported', broken.failures.join(' | '));
  ok(broken.failures.every((f) => f.split(':')[0] === 'luma'), 'named so the report step counts it against Luma (scripts/report.mjs)');

  // An answer that is not JSON has status 200 but was not read: a failed city, never an empty one.
  const garbled = async () => ({ ok: false, status: 200, data: null });
  const city = { city: 'Regina', lat: 50.45, lng: -104.6 };
  ok(await lumaDiscover(city, garbled).then(() => false, () => true), 'a city whose first page cannot be read fails, whatever its status');
  const garbledSweep = await sweepCategories(new Set(), garbled);
  ok(garbledSweep.failures.length === CATEGORIES.length * AREAS.length && !garbledSweep.failures.some((f) => /ceiling/.test(f)),
    'an unreadable area is reported as unreadable, not as cut short', garbledSweep.failures[0]);
  const half = await lumaDiscover(city, async (url) => (/cursor/.test(url) ? { ok: false, status: 503, data: null }
    : { ok: true, status: 200, data: { entries: [entry('evt-r')], has_more: true, next_cursor: 'p2' } }));
  ok(half.events.length === 1 && half.complete === false, 'a city whose later page fails keeps what it read, and does not vouch for it');
}

console.log('\nCompany event feeds (AWS Builder Center, Databricks, Microsoft)');
{
  // Shapes copied from the live payloads of 2026-12-02.
  const aws = {
    eventId: 'a3aca813-f831-3d04-8b6b-d4d59b3784f3', title: "NAMER Community Women's Summit", eventCategory: 'EVENT',
    eventType: 'IN_PERSON', privacy: 'PUBLIC', status: 'PUBLISHED', isLoftEvent: true, tag: 'builder-loft-SF',
    startTime: 1804527000000, endTime: 1804561200000, timezone: 'America/Los_Angeles',
    location: { addressDetails: { addressVisibility: 'REGISTERED_ONLY', city: 'San Francisco', country: 'US', postalCode: '94105', state: 'CA' } },
    description: "The North America Women's Summit will feature panels, workshops, and networking.\n\n Agenda TBC",
  };
  const a = awsBuilderEvent(aws);
  ok(a?.place?.city === 'San Francisco' && a.place.region === 'California', 'AWS: place from the structured address', JSON.stringify(a?.place));
  ok(a?.start_date === localDate(1804527000000, 'America/Los_Angeles') && a.feed === 'awsbuilder' && a.feed_id === `awsbuilder:${aws.eventId}`,
    'AWS: local date, feed and id', `${a?.start_date} ${a?.feed_id}`);
  ok(a?.url === `https://builder.aws.com/connect/event/${aws.eventId}` && a.venue === 'AWS Builder Loft' && a.online === false,
    'AWS: its own event page, the Loft as venue');
  ok(awsBuilderEvent({ ...aws, privacy: 'PRIVATE' }) === null, 'AWS: a private event is dropped');
  ok(awsBuilderEvent({ ...aws, eventType: 'VIRTUAL' }) === null, 'AWS: a virtual event is dropped');
  ok(awsBuilderEvent({ ...aws, eventType: 'HYBRID' }) !== null, 'AWS: a hybrid event is kept (there is a room to go to)');
  ok(awsBuilderEvent({ ...aws, location: { addressDetails: { city: 'Berlin', country: 'DE' } } })?.place == null,
    'AWS: an event abroad has no place');

  const dbx = {
    nid: 41001, title: 'Data + AI World Tour Government', entityUrl: { path: '/events/data-ai-world-tour-government-0' },
    fieldCity: 'Washington, D.C.', fieldCountry: null, fieldEventRegions: [{ entity: { name: 'North America' } }],
    fieldDateTimeTimezone: { startDate: '2026-12-02 07:28:42 UTC', endDate: '2026-12-02 07:28:42 UTC', timezone: 'America/Los_Angeles' },
    fieldEventType: { entity: { name: 'In-Person Event' } },
    fieldEventUrl: { uri: 'https://dataaisummit.databricks.com/flow/db/wt26dca/reg/page/landing' },
    body: { value: '<p>Join data and AI leaders across government.</p>' },
  };
  const d = databricksEvent(dbx);
  ok(d?.place?.city === 'Washington' && d.place.region === 'District of Columbia', 'Databricks: "Washington, D.C." is Washington, DC', JSON.stringify(d?.place));
  ok(d?.start_date === '2026-12-02' && d.end_date === '', 'Databricks: the date as written, not shifted by the placeholder time', `${d?.start_date}|${d?.end_date}`);
  ok(d?.url === 'https://www.databricks.com/events/data-ai-world-tour-government-0' && d.description === 'Join data and AI leaders across government.',
    'Databricks: its own events page, the body as text');
  ok(databricksEvent({ ...dbx, fieldCity: 'Toronto' })?.place?.region === 'Ontario', 'Databricks: a bare "Toronto" is Toronto, Ontario');
  ok(databricksEvent({ ...dbx, fieldEventType: { entity: { name: 'DevConnect' } } }) !== null, 'Databricks: DevConnect kept');
  ok(databricksEvent({ ...dbx, fieldEventType: { entity: { name: 'Workshop' } } }) === null, 'Databricks: "Workshop" (a webinar page) dropped');
  ok(databricksEvent({ ...dbx, fieldEventType: { entity: { name: 'Virtual Event' } } }) === null, 'Databricks: virtual dropped');
  ok(databricksEvent({ ...dbx, title: 'Databricks at Microsoft Ignite' }) === null, 'Databricks: a trade-show booth dropped');
  ok(databricksEvent({ ...dbx, fieldEventRegions: [{ entity: { name: 'Europe/Middle East and Africa' } }] }) === null, 'Databricks: outside North America dropped');
  ok(databricksEvent({ ...dbx, fieldDateTimeTimezone: { startDate: '0026-12-02 07:28:42 UTC' } }) === null, 'Databricks: a year typed "0026" dropped');

  const ms = { content: { id: 'c1', title: 'Microsoft Frontier Tour - Toronto', format: 'In person',
    location: { city: 'Toronto', state: 'Ontario', country: 'Canada' },
    eventDates: { startDate: '2027-01-13T13:00:00.0000000Z', endDate: '2027-01-13T22:00:00.0000000Z' },
    action: { href: 'https://aitour.microsoft.com/flow/microsoft/toronto27/citylanding/page/cityhome' }, description: 'The tour comes to Toronto.' } };
  const m = microsoftEvent(ms);
  ok(m?.place?.city === 'Toronto' && m.start_date === '2027-01-13' && m.end_date === '' && m.feed === 'microsoft',
    'Microsoft: place, local date, one-day event', JSON.stringify([m?.place?.city, m?.start_date, m?.end_date]));
  ok(m?.url === ms.content.action.href && m.feed_id === 'microsoft:c1', 'Microsoft: its own page and id');
  const nyc = microsoftEvent({ content: { ...ms.content, id: 'c2', location: { city: 'New York City', state: 'New York', country: 'United States' },
    action: { href: 'https://msevents.microsoft.com/event?id=2567148180' } } });
  ok(nyc?.place?.city === 'New York', '"New York City" is the New York the rest of the data uses', nyc?.place?.city);
  // Review finding 3: the feed carries real instants. GTC's end, 2027-03-19T00:00Z, is 5pm Pacific on the 18th.
  const gtc = microsoftEvent({ content: { ...ms.content, id: 'c3', location: { city: 'San Jose', state: 'California', country: 'United States' },
    eventDates: { startDate: '2027-03-15T15:00:00.0000000Z', endDate: '2027-03-19T00:00:00.0000000Z' } } });
  ok(gtc?.start_date === '2027-03-15' && gtc.end_date === '2027-03-18', 'Microsoft: midnight UTC is the evening before on the west coast', `${gtc?.start_date}..${gtc?.end_date}`);
  ok(microsoftEvent({ content: { ...ms.content, id: undefined } }) === null, 'Microsoft: a card with no id is skipped, not filed as microsoft:undefined');
  ok(awsBuilderEvent({ ...aws, status: undefined }) === null, 'AWS: no status is not PUBLISHED');
  const tzWrong = awsBuilderEvent({ ...aws, timezone: 'America/New_York', startTime: Date.parse('2027-01-15T05:30:00Z') });
  ok(tzWrong?.start_date === '2027-01-14', 'AWS: the date is read in the venue\'s zone (a Loft event mislabelled Eastern stays on its Pacific day)', tzWrong?.start_date);
  let threw = false;
  try { awsBuilderEvent({ ...aws, timezone: 'Not/AZone', location: {} }); } catch { threw = true; }
  ok(!threw, 'AWS: an invalid zone with no place does not throw (one bad record must not fail the source)');
  ok(microsoftEvent({ content: { ...ms.content, action: { href: 'https://www.gartner.com/en/conferences/na/data-analytics-us' } } }) === null,
    'Microsoft: a third-party show it only attends is dropped');
  ok(microsoftEvent({ content: { ...ms.content, format: 'Digital' } }) === null, 'Microsoft: a digital event is dropped');
}

console.log('\nEmbedded JSON');
ok(assignedJson('<script>window.__SERVER_DATA__ = {"a":{"b":"}{\\"x"}};</script>', 'window.__SERVER_DATA__')?.a?.b === '}{"x',
  'object boundary found through braces inside strings');

console.log('\nRun health');
{
  const entry = (run_on, discover, bySource, failed = 0) => ({ run_on, discover, bySource, failed, written: 1 });
  const weekly = entry('2026-10-08', true, { luma: 8000, meetup: 9000, eventbrite: 6000 });
  const daily = entry('2026-10-15', false, { luma: 8400, meetup: 3300, eventbrite: 400 });
  ok(runEntry({ run_on: '2026-10-25', discover: false, bySource: { luma: 1 }, failedSources: ['x', 'y'], totals: { written: 9 } }).failed === 2,
    'a run is recorded with its failure count, not the list');
  const w = health([weekly, daily], entry('2026-10-25', false, { luma: 8300, meetup: 3200, eventbrite: 390 }));
  ok(w.some((x) => /discovery last ran 2026-10-08, 17 days ago/.test(x)), 'a daily run says when discovery is overdue', w.join(' | '));
  ok(!health([weekly], entry('2026-10-12', false, { luma: 8000 })).some((x) => /discovery/.test(x)), 'discovery four days old: no warning');
  ok(health([], entry('2026-10-25', false, { luma: 1 })).some((x) => /no discovery run recorded/.test(x)), 'no discovery on record: says so');
  ok(!health([daily], entry('2026-10-25', true, { luma: 8300, meetup: 9100, eventbrite: 6100 })).some((x) => /fell/.test(x)),
    'a weekly run is compared with the last weekly run, not with a daily one');
  const drop = health([weekly, daily], entry('2026-10-25', false, { luma: 5000, meetup: 3200, eventbrite: 400 }));
  ok(drop.some((x) => /luma fell from 8400 to 5000/.test(x)), 'a source falling by over 30% is named', drop.join(' | '));
  ok(health([daily], entry('2026-10-25', false, { luma: 8300, meetup: 3300 })).some((x) => /eventbrite fell from 400 to 0/.test(x)),
    'a source gone entirely is named');
  ok(!health([entry('2026-10-15', false, { hackclub: 11 })], entry('2026-10-25', false, { hackclub: 5 })).some((x) => /fell/.test(x)),
    'a small source wobbling is not a warning');
  ok(health([daily], entry('2026-10-25', false, daily.bySource, 3)).some((x) => /3 source\(s\) failed/.test(x)), 'failed sources are counted');
}

console.log('\nOrganisers');
{
  const list = [{ id: 'meetup:a', tech: true }, { id: 'meetup:b' }, { id: 'meetup:c', tech: false }, { id: 'luma-cal:cal-1', tech: true }];
  ok(followed(list).map((o) => o.id).join() === 'meetup:a,luma-cal:cal-1', 'followed: only entries marked tech: true');
  ok(calendarUrlFor('luma-cal:cal-XjMH') === 'https://api.lu.ma/ics/get?entity=calendar&id=cal-XjMH', 'a Luma calendar: its calendar address');
  ok(calendarUrlFor('meetup:sf-python') === 'https://www.meetup.com/sf-python/events/ical/', 'a Meetup group: its events feed');
  ok(calendarUrlFor('eventbrite:12345678') === 'https://www.eventbrite.com/o/12345678', 'an Eventbrite organiser: its page');
  ok(calendarUrlFor('title:luma:Toronto:Happy Hour') === null, 'a stand-in ID has no calendar');
  ok(calendarUrlFor('') === null && calendarUrlFor('tribe:x.org') === null, 'anything else has none to work out');
  const made = organiserFromId('meetup:sf-python', { name: 'SF Python' });
  ok(made.platform === 'meetup' && made.page === 'https://www.meetup.com/sf-python/' && made.url === calendarUrlFor('meetup:sf-python'),
    'an organiser entry made from an ID can be read by step 1', JSON.stringify(made));
  ok(organiserFromId('luma-cal:cal-1').platform === 'luma' && organiserFromId('eventbrite:9').platform === 'eventbrite',
    'Luma and Eventbrite entries get their platform');

  // sources-*.json proposals: a URL and no "tech": false marks the organiser tech; there are no bans.
  const src = { id: 'meetup:sf-python', platform: 'meetup', url: 'https://www.meetup.com/sf-python/events/ical/', name: 'SF Python' };
  const orgs = [{ id: 'meetup:sf-python', judged: { tech: 1, not_tech: 0 }, titles_seen: ['x'] }];
  const marked = proposeOrganiser(orgs, src, { url: 'https://www.meetup.com/sf-python/', reason: 'big group' }, 'sources-dec01-d1.json', '2026-12-01');
  ok(marked.result === 'marked' && orgs[0].tech === true && orgs[0].reason === 'proposed in sources-dec01-d1.json: big group'
    && orgs[0].judged.tech === 1, 'a proposal marks a known organiser tech, keeping its tally', JSON.stringify(orgs[0]));
  const fresh = [];
  ok(proposeOrganiser(fresh, src, { url: 'x' }, 'sources-dec01-d1.json', '2026-12-01').result === 'added' && fresh[0]?.tech === true
    && fresh[0].judged.tech === 0 && fresh[0].added === '2026-12-01', 'a proposal adds an unknown organiser, marked tech', JSON.stringify(fresh[0]));
  const banList = [{ id: 'meetup:sf-python', tech: true }];
  const ban = proposeOrganiser(banList, src, { url: 'x', tech: false, reason: 'all wine nights' }, 'sources-dec01-d1.json', '2026-12-01');
  ok(ban.result === 'ignored' && /never banned/.test(ban.warning) && banList[0].tech === true, '"tech": false is ignored with a warning; the mark stays');
  const judgeEach = [];
  ok(proposeOrganiser(judgeEach, src, { url: 'x', judge_each: true }, 'f.json', '2026-12-01').result === 'ignored' && !judgeEach.length,
    'a judge_each proposal is ignored: that mark no longer exists');
  ok(proposeOrganiser(banList, src, { url: 'x' }, 'f.json', '2026-12-01').result === 'already', 'an organiser already marked is left alone');
}

console.log('\nLuma descriptions (fetched once)');
{
  const doc = { event: { api_id: 'evt-1' }, description_mirror: { type: 'doc', content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Getting visitors   to your site' }, { type: 'text', text: ' is half the battle.' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Bring\na laptop.' }] }] } };
  ok(parseDescription(JSON.stringify(doc)) === 'Getting visitors to your site is half the battle. Bring a laptop.',
    'the event description is read from Luma\'s document, whitespace collapsed', parseDescription(JSON.stringify(doc)));
  const long = { description_mirror: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'word '.repeat(400) }] }] } };
  ok(parseDescription(JSON.stringify(long)).length <= 600, 'capped at 600 characters', String(parseDescription(JSON.stringify(long)).length));
  ok(parseDescription('<html><head><meta property="og:description" content="An  evening of   demos."></head></html>') === 'An evening of demos.',
    'an event page falls back to its og:description');
  ok(parseDescription('not json, not html') === '' && parseDescription('{"message":"error"}') === '', 'nothing readable: empty');

  const fresh = { feed_source: 'luma', feed_id: 'luma:evt-abc' };
  ok(needsDetails(fresh, undefined) === true, 'a new Luma event needs its description');
  ok(needsDetails(fresh, { feed_id: 'luma:evt-abc', details_done: true }) === false, 'not when its previous record has details_done');
  ok(needsDetails(fresh, { feed_id: 'luma:evt-abc' }) === true, 'a previous record without details_done: still needed');
  ok(needsDetails({ feed_source: 'meetup', feed_id: 'meetup:1' }, undefined) === false, 'a Meetup event never');
  ok(needsDetails({ feed_source: 'luma', feed_id: 'series:abc' }, undefined) === false, 'a Luma record with no event ID (a series) cannot be fetched');
  // Review finding 2: an event its description shows is not tech is kept, locked not tech, so it is never fetched again.
  const locked = lockNotTech({ ...fresh, name: 'Keychain Party', details_done: true }, { reason: 'context: non-tech yoga' }, '2026-12-01');
  ok(locked.tech_decision === false && locked.decided_title === 'Keychain Party' && locked.details_done === true
    && /context: non-tech yoga/.test(locked.decision_reason) && needsDetails(fresh, locked) === false,
    'dropped on its fetched description: kept as not tech, and not fetched on the next run', JSON.stringify(locked));
}

console.log('\nStep 1 writes data/events.json (mergeRun)');
{
  const TODAY = '2026-12-01';
  const base = { type: 'workshop', topics: [], region: 'Ontario', country: 'Canada', venue: '', cadence: 'one-off', month: 'December',
    next_date_end: '', last_date: '', status: 'upcoming', attendance: '', cost: 'free', audience: '', description: 'Listed on Luma by X.' };
  const hand = { ...base, name: 'Hack Canada', city: 'Toronto', type: 'hackathon', cadence: 'annual', month: 'January', next_date: '2027-01-08',
    url: 'https://hackcanada.org/', source: 'https://hackcanada.org/', description: 'A student hackathon.',
    hand_checked: true, needs_curator: '', page_seen: '', tech_decision: true, decided_title: 'Hack Canada', decided_on: '2026-11-30',
    decision_reason: 'kept before the new workflow', details_done: true };
  // A run record, as section 6 of run.mjs builds it: no decision yet.
  const rec = (o) => ({ ...base, city: 'Toronto', next_date: '2026-12-10', url: `https://luma.com/${o.feed_id}`, source: `https://luma.com/${o.feed_id}`,
    feed_source: 'luma', feed_via: 'luma-area:Toronto', feed_organiser: 'X', feed_relevance: 'title: hint ai', feed_organiser_id: 'luma-cal:cal-1',
    feed_first_seen: TODAY, feed_last_seen: TODAY, ...o });
  const locked = (o) => ({ ...rec(o), feed_first_seen: '2026-11-01', feed_last_seen: '2026-11-30', tech_decision: true, decided_title: o.name,
    decided_on: '2026-11-30', decision_reason: 'kept before the new workflow', details_done: true });
  const seen = new Set(['luma-area:Toronto', 'luma:Toronto']);
  const merge = (prev, run, opts = {}) => mergeRun(prev, run, { seenSources: seen, today: TODAY, ...opts });
  const byId = (events) => Object.fromEntries(events.map((e) => [e.feed_id || e.name, e]));

  const previous = [hand, locked({ name: 'AI Night', feed_id: 'luma:evt-1', description: 'A night of AI demos.' })];
  const run = [rec({ name: 'AI Night', feed_id: 'luma:evt-1' }), rec({ name: 'Keychain Party', feed_id: 'luma:evt-2', feed_relevance: 'no term in title or context' })];
  const first = merge(previous, run);
  const second = merge(first.events, run);
  ok(JSON.stringify(second.events) === JSON.stringify(first.events) && !second.unlocked.length, 'two runs: second run changes nothing');
  const ai = byId(first.events)['luma:evt-1'];
  ok(ai.tech_decision === true && ai.decided_on === '2026-11-30' && ai.feed_first_seen === '2026-11-01' && ai.details_done === true,
    'the lock, first-seen date and details_done are carried forward by feed_id', JSON.stringify(ai));
  ok(ai.description === 'A night of AI demos.', 'a fetched description is kept when the read brings only the stand-in');
  ok(!('tech_decision' in byId(first.events)['luma:evt-2']), 'a new event arrives undecided');
  ok(JSON.stringify(byId(first.events)['Hack Canada']) === JSON.stringify(hand), 'hand-checked records are byte-identical after merge');
  ok(first.events.filter((e) => e.feed_id === 'luma:evt-1').length === 1, 'no duplicate events');

  // A source that failed this run: its events are kept, locks and all.
  const calEvent = locked({ name: 'Rust Meetup', feed_id: 'luma:evt-9', feed_via: 'luma-cal:cal-7', next_date: '2026-12-20' });
  const failed = merge([hand, calEvent], run, { seenSources: new Set(['luma-area:Toronto']) });
  const kept = byId(failed.events)['luma:evt-9'];
  ok(kept && kept.tech_decision === true && kept.decided_title === 'Rust Meetup', 'failed source keeps its events and locks');
  const read = merge([hand, calEvent], run, { seenSources: new Set(['luma-area:Toronto', 'luma-cal:cal-7']) });
  ok(!byId(read.events)['luma:evt-9'], 'a source read in full without the event: taken down');

  // A series keeps its ID across runs; its lock survives the next session moving on.
  const series = locked({ name: 'Code & Coffee #41', feed_id: 'series:abc', cadence: 'weekly', next_date: '2026-12-03', decision_reason: 'judged tech: devs' });
  const moved = merge([hand, series], [rec({ name: 'Code & Coffee #42', feed_id: 'series:abc', cadence: 'weekly', next_date: '2026-12-10' })]);
  const s2 = byId(moved.events)['series:abc'];
  ok(s2.tech_decision === true && s2.next_date === '2026-12-10' && !moved.unlocked.length, 'series keeps its lock when its next date moves', JSON.stringify(s2));

  // F1: a different title removes the lock.
  const renamed = merge(previous, [rec({ name: 'Wine Night', feed_id: 'luma:evt-1' })]);
  const w = byId(renamed.events)['luma:evt-1'];
  ok(renamed.unlocked.includes('luma:evt-1') && !('tech_decision' in w) && !('decided_title' in w) && !('decision_reason' in w),
    'title change: unlocked, and the record has no tech_decision', JSON.stringify(renamed.unlocked));

  // Boards and marked organisers are decided by step 1 itself.
  const org = merge([hand], [rec({ name: 'Founders Poker', feed_id: 'luma:evt-5', feed_relevance: 'organiser marked tech' }),
    rec({ name: 'Wine Tasting', feed_id: 'mlh:1', feed_source: 'mlh', feed_relevance: 'tech board' })]);
  ok(byId(org.events)['luma:evt-5'].tech_decision === true && byId(org.events)['luma:evt-5'].decision_reason === 'organiser marked tech'
    && byId(org.events)['luma:evt-5'].decided_title === 'Founders Poker', 'marked-organiser record gets tech_decision: true');
  ok(byId(org.events)['mlh:1'].tech_decision === true && byId(org.events)['mlh:1'].decision_reason === 'tech board', 'a board record gets tech_decision: true');
  const orgAgain = merge(org.events, [rec({ name: 'Founders Poker', feed_id: 'luma:evt-5', feed_relevance: 'organiser marked tech' }),
    rec({ name: 'Wine Tasting', feed_id: 'mlh:1', feed_source: 'mlh', feed_relevance: 'tech board' })], { today: '2026-12-02' });
  ok(byId(orgAgain.events)['luma:evt-5'].decided_on === TODAY, 'a standing board or organiser decision keeps its date');

  // A script copy of a hand-checked event is dropped; the hand-checked one wins.
  const twin = merge([hand], [rec({ name: 'Hack Canada', feed_id: 'luma:evt-7', url: 'https://hackcanada.org/' })]);
  ok(twin.events.length === 1 && twin.events[0].hand_checked, 'a script record duplicating a hand-checked event is dropped');

  // Held events stay 60 days under Past, then go.
  const held = locked({ name: 'Old Night', feed_id: 'luma:evt-old', next_date: '2026-11-20' });
  const gone = locked({ name: 'Older Night', feed_id: 'luma:evt-older', next_date: '2026-09-01' });
  const past = merge([hand, held, gone], []);
  ok(byId(past.events)['luma:evt-old']?.status === 'past' && !byId(past.events)['luma:evt-older'], 'a held event stays as past for 60 days, then expires');

  // Protection: step 1 refuses to save a hand-checked record changed outside an op.
  const changed = [{ ...hand, next_date: '2027-02-01' }];
  const errs = checkHandChecked([hand], changed, []);
  ok(errs.length === 1 && /Hack Canada/.test(errs[0]), 'protection reports a hand-checked record changed outside an op', errs.join(' | '));
  ok(!checkHandChecked([hand], changed, [{ action: 'update', name: 'Hack Canada', city: 'Toronto' }]).length, 'the same change through an op is allowed');
  ok(!checkHandChecked([hand], [{ ...hand, needs_curator: 'page changed', page_seen: '2026-12-01 abc' }], []).length,
    'needs_curator and page_seen are bookkeeping, written directly');
  ok(checkHandChecked([hand], [], []).some((x) => /missing/.test(x)), 'a hand-checked record gone without an op is reported');
  ok(!first.protectionErrors.length, 'mergeRun reports no protection errors when hand-checked records pass through');

  // Review finding 1: identity carries the region (Manhattan, Kansas is not New York).
  const ksHand = { ...hand, name: 'Bank Tech Showcase', city: 'Manhattan', region: 'Kansas', country: 'United States' };
  ok(!checkHandChecked([ksHand], [{ ...ksHand, next_date: '' }], [{ action: 'update', name: ksHand.name, city: 'Manhattan', region: 'Kansas',
    match: { name: ksHand.name, city: 'Manhattan', region: 'Kansas' } }]).length, 'a Manhattan, Kansas change through an op is allowed');

  // Review finding 4: the tally mark travels with the event, through an unlock.
  const tallied = { ...locked({ name: 'AI Night', feed_id: 'luma:evt-1' }), tallied: 'tech' };
  const retitled = byId(merge([hand, tallied], [rec({ name: 'AI Night (sold out)', feed_id: 'luma:evt-1' })]).events)['luma:evt-1'];
  ok(!('tech_decision' in retitled) && retitled.tallied === 'tech', 'an unlocked event keeps the record that it was already counted', JSON.stringify(retitled));

  // Review finding 6: one event moving between a single listing and a series keeps its lock, and is not listed twice.
  const single = locked({ name: 'Code & Coffee', feed_id: 'luma:evt-cc', feed_organiser: 'Devs TO', decision_reason: 'AI tech pass: devs' });
  const toSeries = merge([hand, single], [rec({ name: 'Code & Coffee', feed_id: 'series:cc', cadence: 'weekly', feed_organiser: 'Devs TO' })],
    { turnedAway: new Set(['luma:evt-cc']) });
  ok(byId(toSeries.events)['series:cc']?.tech_decision === true && !byId(toSeries.events)['luma:evt-cc'],
    'a single that becomes a series keeps its lock', JSON.stringify(byId(toSeries.events)['series:cc']));
  const ser = locked({ name: 'Code & Coffee #5', feed_id: 'series:cc', cadence: 'weekly', feed_organiser: 'Devs TO', feed_via: '', next_date: '2026-12-08' });
  const toSingle = merge([hand, ser], [rec({ name: 'Code & Coffee #6', feed_id: 'luma:evt-c6', feed_organiser: 'Devs TO', next_date: '2026-12-15' })],
    { seenSources: new Set() });
  ok(byId(toSingle.events)['luma:evt-c6']?.tech_decision === true && !byId(toSingle.events)['series:cc'],
    'a series listed as one session keeps its lock, and the carried series row is dropped', toSingle.events.map((e) => e.feed_id).join());
  const other = merge([hand, locked({ name: 'Code & Coffee', feed_id: 'luma:evt-x', feed_organiser: 'Someone else' })],
    [rec({ name: 'Code & Coffee', feed_id: 'luma:evt-y', feed_organiser: 'Devs TO' })]);
  ok(!('tech_decision' in byId(other.events)['luma:evt-y']), 'another organiser\'s same title does not lend its lock');

  // Sure-word titles skip the AI tech pass (maintainer, 2026-12-01; accuracy report test 3):
  // step 1 decides them tech, locks them and counts them toward the organiser's tally.
  const sureRec = (o) => rec({ feed_relevance: 'title: sure ai agent, hackathon', ...o });
  const sure = merge([hand], [sureRec({ name: 'AI Agent Hackathon', feed_id: 'luma:evt-s1' })]);
  const s1 = byId(sure.events)['luma:evt-s1'];
  ok(s1.tech_decision === true && s1.decided_title === 'AI Agent Hackathon' && s1.decided_on === TODAY
    && s1.decision_reason === 'sure term: ai agent, hackathon' && s1.tallied === 'tech',
    'a new event with a sure term in its title is decided tech by step 1, locked and marked tallied', JSON.stringify(s1));
  ok(JSON.stringify(sure.decidedSure) === JSON.stringify(['luma:evt-s1']), 'mergeRun lists the events it decided on a sure term', JSON.stringify(sure.decidedSure));
  const ctxSure = merge([hand], [rec({ name: 'Decrypting DeSci', feed_id: 'luma:evt-c1', feed_relevance: 'context: sure blockchain, web3' })]);
  ok(!('tech_decision' in byId(ctxSure.events)['luma:evt-c1']) && !ctxSure.decidedSure.length,
    'a sure term only in the context does not decide: the event is left to the AI pass');
  const hintOnly = merge([hand], [rec({ name: 'AI Night', feed_id: 'luma:evt-h1' })]);
  ok(!('tech_decision' in byId(hintOnly.events)['luma:evt-h1']), 'a hint-only title is still left to the AI pass');
  const aiNo = { ...locked({ name: 'Agentic Marketers Dinner', feed_id: 'luma:evt-k1', feed_relevance: 'title: sure agentic' }),
    tech_decision: false, decision_reason: 'AI tech pass: marketers', tallied: 'not_tech' };
  const keptNo = merge([hand, aiNo], [sureRec({ name: 'Agentic Marketers Dinner', feed_id: 'luma:evt-k1', feed_relevance: 'title: sure agentic' })],
    { organisers: [] });
  const k1 = byId(keptNo.events)['luma:evt-k1'];
  ok(k1.tech_decision === false && k1.decision_reason === 'AI tech pass: marketers' && !keptNo.decidedSure.length && !keptNo.organisers.length,
    'an event already decided on the same title keeps its decision, and is not counted again', JSON.stringify(k1));

  // The tally: shared with the AI pass (tech-pass/lib.mjs tallyDecisions).
  const orgs = [{ id: 'luma-cal:cal-1', name: 'X', judged: { tech: 1, not_tech: 1 }, titles_seen: ['Old one'] },
    { id: 'luma-cal:cal-other', name: 'Other' }];
  const tallied1 = merge([hand], [sureRec({ name: 'AI Agent Hackathon', feed_id: 'luma:evt-s1' })], { organisers: orgs });
  const o1 = tallied1.organisers.find((o) => o.id === 'luma-cal:cal-1');
  ok(o1.judged.tech === 2 && o1.judged.not_tech === 1 && o1.titles_seen.join('|') === 'Old one|AI Agent Hackathon' && o1.tech !== true,
    'a sure-term decision counts toward the organiser tally like an AI tech judgement', JSON.stringify(o1));
  ok(orgs[0].judged.tech === 1 && JSON.stringify(tallied1.organisers.find((o) => o.id === 'luma-cal:cal-other')) === JSON.stringify(orgs[1]),
    'the organisers passed in are not changed; untouched entries are returned as they were');
  const again2 = merge(tallied1.events, [sureRec({ name: 'AI Agent Hackathon', feed_id: 'luma:evt-s1' })], { organisers: tallied1.organisers });
  ok(again2.organisers.find((o) => o.id === 'luma-cal:cal-1').judged.tech === 2 && !again2.decidedSure.length
    && JSON.stringify(again2.events) === JSON.stringify(tallied1.events), 'the next run finds it decided: no second count, nothing changes');
  const newOrg = merge([hand], [sureRec({ name: 'AI Agent Hackathon', feed_id: 'luma:evt-s1', feed_organiser_id: 'luma-cal:cal-new', feed_organiser: 'New Org' })]);
  const on = newOrg.organisers.find((o) => o.id === 'luma-cal:cal-new');
  ok(on && on.judged.tech === 1 && on.name === 'New Org' && on.added === TODAY, 'an organiser met for the first time gets an entry with its tally', JSON.stringify(on));

  // The third tech judgement earns the mark, by the AI pass's rules.
  const two = [{ id: 'luma-cal:cal-1', name: 'X', judged: { tech: 2, not_tech: 0 }, titles_seen: [] }];
  const third = merge([hand], [sureRec({ name: 'AI Agent Hackathon', feed_id: 'luma:evt-s1', city: 'Ottawa' })], { organisers: two });
  const m1 = third.organisers.find((o) => o.id === 'luma-cal:cal-1');
  ok(m1.tech === true && m1.url === calendarUrlFor('luma-cal:cal-1') && m1.reason === `auto: 3 judged tech, ${TODAY}`
    && m1.home?.city === 'Ottawa' && JSON.stringify(third.marked) === JSON.stringify(['luma-cal:cal-1']),
    'a third tech judgement from a sure term earns the mark, with URL and home', JSON.stringify(m1));
  const standTwo = [{ id: 'title:luma:Toronto:AI Agent Hackathon', judged: { tech: 2, not_tech: 0 }, titles_seen: [] }];
  const standRun = merge([hand], [sureRec({ name: 'AI Agent Hackathon', feed_id: 'luma:evt-s1', feed_organiser_id: 'title:luma:Toronto:AI Agent Hackathon' })],
    { organisers: standTwo });
  ok(standRun.organisers[0].judged.tech === 3 && standRun.organisers[0].tech !== true && !standRun.marked.length,
    'a title: stand-in organiser at 3 is not marked', JSON.stringify(standRun.organisers[0]));

  // F1: a title change re-opens a sure-term decision; the tally moves, it is not added to.
  const sureLocked = { ...byId(tallied1.events)['luma:evt-s1'] };
  const toHint = merge([hand, sureLocked], [rec({ name: 'AI Night', feed_id: 'luma:evt-s1' })], { organisers: tallied1.organisers });
  const th = byId(toHint.events)['luma:evt-s1'];
  ok(!('tech_decision' in th) && th.tallied === 'tech' && toHint.unlocked.includes('luma:evt-s1')
    && toHint.organisers.find((o) => o.id === 'luma-cal:cal-1').judged.tech === 2,
    'a sure-term decision re-opened by a title change goes to the AI pass, still marked tallied', JSON.stringify(th));
  const toSure = merge([hand, sureLocked], [sureRec({ name: 'AI Agent Hackathon II', feed_id: 'luma:evt-s1', feed_relevance: 'title: sure hackathon' })],
    { organisers: tallied1.organisers });
  const ts = byId(toSure.events)['luma:evt-s1'];
  const ots = toSure.organisers.find((o) => o.id === 'luma-cal:cal-1');
  ok(ts.tech_decision === true && ts.decided_title === 'AI Agent Hackathon II' && ts.decision_reason === 'sure term: hackathon'
    && ots.judged.tech === 2 && ots.titles_seen.at(-1) === 'AI Agent Hackathon II' && !toSure.unlocked.length && toSure.decidedSure.includes('luma:evt-s1'),
    'a new title that still has a sure term is decided again at once; its count moves, not adds', JSON.stringify({ ts, judged: ots.judged }));
  const fromAi = { ...locked({ name: 'Wine Night', feed_id: 'luma:evt-w1' }), tech_decision: false, decision_reason: 'AI tech pass: wine', tallied: 'not_tech' };
  const flip = merge([hand, fromAi], [sureRec({ name: 'Wine Night: AI Agent Hackathon', feed_id: 'luma:evt-w1' })],
    { organisers: [{ id: 'luma-cal:cal-1', judged: { tech: 0, not_tech: 1 }, titles_seen: [] }] });
  ok(flip.organisers[0].judged.tech === 1 && flip.organisers[0].judged.not_tech === 0 && byId(flip.events)['luma:evt-w1'].tallied === 'tech',
    'an AI "not tech" re-opened into a sure title moves its count from not_tech to tech', JSON.stringify(flip.organisers[0].judged));
}

console.log('\nHand-checked refresh (refreshOne)');
{
  const TODAY = '2026-12-01';
  const filler = '<p>' + 'Join builders from across the region for talks, workshops and a hackathon. '.repeat(10) + '</p>';
  const page = (inner) => `<html><head><title>Hack Canada</title></head><body>${filler}${inner}</body></html>`;
  const withDate = page('<p>January 8, 2027 at Myhal Centre</p>');
  const hc = { name: 'Hack Canada', city: 'Toronto', cadence: 'annual', status: 'upcoming', next_date: '2027-01-08', next_date_end: '2027-01-10',
    last_date: '2026-03-06', url: 'https://hackcanada.org/', hand_checked: true, needs_curator: '' };
  const seenAs = (body) => fingerprint(body, '2026-11-30');

  const same = refreshOne({ ...hc, page_seen: seenAs(withDate) }, withDate, TODAY);
  ok(same.op === null && !same.needs_curator && same.page_seen === null, 'unchanged fingerprint: no op, no flag', JSON.stringify(same));
  ok(/^2026-11-30 [0-9a-f]{40}$/.test(seenAs(withDate)), 'page_seen is the date and a sha1 of the readable text', seenAs(withDate));

  const confirmed = refreshOne({ ...hc, page_seen: '2026-11-01 0000' }, withDate, TODAY);
  ok(confirmed.op === null && !confirmed.needs_curator && confirmed.page_seen?.startsWith(`${TODAY} `),
    'changed page still showing the known date: confirmed, fingerprint updated', JSON.stringify(confirmed));

  const held = refreshOne({ ...hc, next_date: '2026-11-20', next_date_end: '2026-11-22', page_seen: seenAs(withDate) }, withDate, TODAY);
  ok(held.op?.action === 'update' && held.op.set.last_date === '2026-11-20' && held.op.set.next_date === '' && held.op.set.next_date_end === ''
    && held.op.set.status === 'recurring-tbd', 'rollover when next_date < today', JSON.stringify(held.op));
  const oneOff = refreshOne({ ...hc, cadence: 'one-off', next_date: '2026-11-20', next_date_end: '', page_seen: '' }, '', TODAY);
  ok(oneOff.op?.set.status === 'past', 'a one-off rolls over to past, whatever the page', JSON.stringify(oneOff.op));
  ok(oneOff.op.match.name === 'Hack Canada' && oneOff.op.reason, 'the rollover is an ordinary update op with a reason');
  // Review finding 3: a page that changed by the rollover run may announce the next edition.
  const heldChanged = refreshOne({ ...hc, next_date: '2026-11-20', next_date_end: '2026-11-22', page_seen: '2026-11-01 0000' }, withDate, TODAY);
  ok(heldChanged.op?.set.status === 'recurring-tbd' && /^rolled over; page changed/.test(heldChanged.needs_curator || ''),
    'rollover on a changed page: rolled over and sent to a curator to look for the next edition', JSON.stringify(heldChanged.needs_curator));
  ok(held.needs_curator === null, 'rollover on an unchanged page: nothing for a curator');

  const ld = page('<script type="application/ld+json">{"@type":"Event","name":"Hack Canada","startDate":"2027-01-15","endDate":"2027-01-17"}</script><p>Dates soon</p>');
  const moved = refreshOne({ ...hc, page_seen: '2026-11-01 0000' }, ld, TODAY);
  ok(moved.op?.action === 'update' && moved.op.set.next_date === '2027-01-15' && moved.op.set.next_date_end === '2027-01-17' && !moved.needs_curator,
    'JSON-LD new date: update op', JSON.stringify(moved.op));

  const noDate = page('<p>Sponsors wanted. Dates to be announced.</p>');
  const changed = refreshOne({ ...hc, page_seen: '2026-11-01 0000' }, noDate, TODAY);
  ok(changed.op === null && /^page changed: /.test(changed.needs_curator || '') && changed.page_seen?.startsWith(TODAY),
    'changed page without the date: needs_curator set', JSON.stringify(changed));
  const tbd = refreshOne({ ...hc, next_date: '', next_date_end: '', status: 'recurring-tbd', page_seen: '2026-11-01 0000' }, ld, TODAY);
  ok(tbd.op === null && /2027-01-15/.test(tbd.needs_curator || ''), 'an event with no date: a JSON-LD date goes to a curator, not straight in', JSON.stringify(tbd));

  const stub = refreshOne({ ...hc, page_seen: '2026-11-01 0000' }, '<html>captcha</html>', TODAY);
  ok(stub.op === null && stub.needs_curator === 'page could not be read' && stub.page_seen === null, 'stub body: needs_curator "page could not be read"');

  const cleared = refreshOne({ ...hc, page_seen: '', needs_curator: 'page could not be read' }, withDate, TODAY);
  ok(cleared.needs_curator === '', 'a page that could not be read, read now: its "could not be read" flag is cleared', JSON.stringify(cleared));
  const kept = refreshOne({ ...hc, page_seen: seenAs(withDate), needs_curator: 'page changed: x' }, withDate, TODAY);
  ok(kept.needs_curator === null, 'any other flag stays until a curator resolves it');
  const first = refreshOne({ ...hc, page_seen: '' }, noDate, TODAY);
  ok(first.op === null && !first.needs_curator && first.page_seen?.startsWith(TODAY), 'first visit: records the page, sends nothing to a curator', JSON.stringify(first));

  const trimmed = trimPage(ld);
  ok(trimmed.length < ld.length && jsonLdEvents(trimmed, TODAY)[0]?.start === '2027-01-15' && fingerprint(trimmed, TODAY) === fingerprint(ld, TODAY),
    'a page is cached trimmed: its JSON-LD and readable text, same fingerprint');
}

console.log('\nStep 1 flags (review finding 5)');
{
  const cities = ['Toronto', 'Ottawa', 'San Francisco'];
  const p = (...a) => parseRunArgs(a, cities);
  const all = p('--discover', '--dry-run', '--no-details', '--city=Toronto,San Francisco', '--handchecked-limit=5');
  ok(!all.error && all.discover && all.dryRun && all.noDetails && [...all.cities].join() === 'Toronto,San Francisco' && all.handcheckedLimit === 5,
    'every flag is read', JSON.stringify({ ...all, cities: [...all.cities] }));
  ok(!p().error && p().handcheckedLimit === Infinity && p().cities.size === 0, 'no flags: every city, every hand-checked event');
  ok(p('--handchecked-limit=0').handcheckedLimit === 0, '--handchecked-limit=0 refreshes none');
  ok(/unknown/i.test(p('--dryrun').error || ''), 'a misspelt flag is an error, not a full run that writes', p('--dryrun').error);
  ok(/unknown/i.test(p('--city', 'Toronto').error || ''), '"--city Toronto" (no =) is an error');
  ok(/whole number/.test(p('--handchecked-limit').error || '') && /whole number/.test(p('--handchecked-limit=').error || '')
    && /whole number/.test(p('--handchecked-limit=2.5').error || ''), 'a limit that is not a whole number is an error');
  ok(/Torotno/.test(p('--city=Torotno').error || ''), 'a city not in cities.json is an error, named');
}

console.log('\nTerm matcher');
{
  const L = loadLists();
  const c = (t) => classifyText(t, L);
  ok(c('AI Agent for Real Estate').verdict === 'sure' && c('AI Agent for Real Estate').sure.includes('ai agent'),
    'a phrase is sure where its first word alone is a hint (longest match wins)', JSON.stringify(c('AI Agent for Real Estate')));
  const fy = c('Founders Yoga Morning');
  ok(fy.verdict === 'drop' && fy.hint.includes('founders') && fy.nontech.includes('yoga'), 'hint + non-tech: drop', JSON.stringify(fy));
  ok(c('Yoga Founders Software Product Event').verdict === 'sure', 'a sure term keeps, whatever else the title says');
  ok(c('AI Night').verdict === 'hint', 'a hint alone: hint');
  const dy = c('Donation Yoga Class');
  ok(dy.verdict === 'drop' && dy.hint.length === 0, 'non-tech only: drop', JSON.stringify(dy));
  ok(c('Keychain Party').verdict === 'none', 'no term from any list: none');
  ok(c('Claude Code Meetup').verdict === 'sure' && c('Claude').verdict === 'hint', '"claude code" is sure, "claude" a hint');
  ok(!c('Said hello').hint.includes('ai'), 'matching is whole-word: "said" holds no "ai"');
}

console.log(failed ? `\n${failed} CHECK(S) FAILED` : `\nALL ${passed} FEED CHECKS PASSED`);
process.exit(failed ? 1 : 0);
