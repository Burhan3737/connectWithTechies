/**
 * Step 1's command line. It writes data/events.json, so a flag it does not
 * know is an error, never a silent full run: "--dryrun" once would have written
 * everything, and "--city Toronto" (no "=") read all 47 cities and ~1,500 calendars.
 *
 *   parseRunArgs(argv, cityNames) -> { discover, dryRun, noDetails, cities: Set, handcheckedLimit, help, error? }
 */
export const RUN_USAGE = `usage: node scripts/feeds/run.mjs [--discover] [--dry-run] [--no-details] [--city=A[,B]] [--handchecked-limit=N]

  --discover              also search Meetup and Eventbrite city by city, and read Bevy (weekly)
  --dry-run               report, write nothing
  --no-details            do not fetch new Luma events' descriptions this run
  --city=Toronto[,Ottawa] only these cities (names as in data/feeds/cities.json): their city
                          searches and the followed calendars whose home is one of them
  --handchecked-limit=N   refresh only the first N hand-checked events (0: none; default: all)`;

export function parseRunArgs(argv, cityNames = []) {
  const out = { discover: false, dryRun: false, noDetails: false, cities: new Set(), handcheckedLimit: Infinity, help: false };
  const known = new Set(cityNames);
  for (const a of argv) {
    if (a === '--discover') out.discover = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '--no-details') out.noDetails = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else if (a === '--handchecked-limit' || a.startsWith('--handchecked-limit=')) {
      const v = a.slice('--handchecked-limit='.length);
      if (!/^\d+$/.test(v)) return { ...out, error: `--handchecked-limit needs a whole number, as --handchecked-limit=5 (got "${a}")` };
      out.handcheckedLimit = Number(v);
    } else if (a.startsWith('--city=')) {
      const names = a.slice(7).split(',').map((s) => s.trim()).filter(Boolean);
      const unknown = names.filter((c) => !known.has(c));
      if (!names.length || unknown.length) {
        return { ...out, error: `--city: ${unknown.length ? `${unknown.join(', ')} not in data/feeds/cities.json` : 'no city given'}` };
      }
      names.forEach((c) => out.cities.add(c));
    } else return { ...out, error: `unknown option "${a}"` };
  }
  return out;
}
