/** The scheduler's memory: one JSON file, replaced whole so a crash never leaves half of it. */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function openStore(dir, initial) {
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'state.json');
  let data = null;
  if (existsSync(file)) {
    try { data = JSON.parse(readFileSync(file, 'utf8')); }
    catch { renameSync(file, `${file}.damaged-${Date.now()}`); }
  }
  data = { ...initial(), ...data };
  const save = () => {
    writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 1) + '\n');
    // Windows refuses the swap while a virus scanner holds the old file open.
    for (let i = 0; ; i++) {
      try { return renameSync(`${file}.tmp`, file); }
      catch (err) { if (i >= 20) throw err; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25); }
    }
  };
  return { dir, data, save };
}
