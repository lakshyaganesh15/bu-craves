/**
 * Supabase returns at most 1000 rows per request, whatever `.limit()` says. This reads every page until a short page comes back.
 * `build(from, to)` must return the query for that row range and use a STABLE order (e.g. .order("id")) so pages never overlap.
 */
export async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null }>, pageSize = 1000, maxPages = 20): Promise<T[]> {
  const out: T[] = [];
  for (let page = 0; page < maxPages; page++) {
    const from = page * pageSize;
    const { data } = await build(from, from + pageSize - 1);
    if (!data || data.length === 0) break;
    out.push(...data);
    if (data.length < pageSize) break;
  }
  return out;
}
