/**
 * Reading sources side by side without changing what a run produces.
 *
 * De-duplication keeps the first copy among sources of equal rank, so the order
 * candidates are collected in decides the output. Callers therefore fetch
 * through here and take the results afterwards, in input order, rather than as
 * each answer lands. Politeness is not handled here: lib/http.mjs already makes
 * one request at a time per host, with a pause between them.
 */

/**
 * fn(item, index) for every item, at most `limit` in flight -> the results in
 * input order. A failure is that item's `{ error }` and never rejects the call,
 * so one dead source cannot lose what the others read.
 */
export async function mapInOrder(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      try { results[i] = await fn(items[i], i); }
      catch (error) { results[i] = { error }; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}
