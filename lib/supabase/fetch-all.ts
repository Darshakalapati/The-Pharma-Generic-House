/**
 * Read every row of a query, not just the first thousand.
 *
 * Supabase's API returns at most 1,000 rows per request and says nothing when
 * it cuts a result short, so a 4,000-row list quietly arrives as its first
 * quarter. This asks for the rows a page at a time and joins them back up.
 *
 * The callback must apply a stable `.order(...)` before `.range(from, to)`,
 * otherwise pages can overlap or skip rows.
 */
const PAGE_SIZE = 1000;
/** Pages requested together once the first page shows there are more. */
const BATCH = 4;
/** Safety stop: 50 pages is 50,000 rows, far beyond the catalogue. */
const MAX_PAGES = 50;

type PageResult<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

export async function fetchAllRows<T>(
  page: (from: number, to: number) => PageResult<T>
): Promise<T[]> {
  const first = await page(0, PAGE_SIZE - 1);
  if (first.error || !first.data) return [];

  const rows: T[] = [...first.data];
  if (first.data.length < PAGE_SIZE) return rows;

  for (let next = 1; next < MAX_PAGES; next += BATCH) {
    const results = await Promise.all(
      Array.from({ length: BATCH }, (_, i) => {
        const from = (next + i) * PAGE_SIZE;
        return page(from, from + PAGE_SIZE - 1);
      })
    );

    let finished = false;
    for (const result of results) {
      // A failed page ends the read with what has arrived so far: a shorter
      // list is a better outcome than an error page.
      if (result.error || !result.data) {
        finished = true;
        break;
      }
      rows.push(...result.data);
      if (result.data.length < PAGE_SIZE) {
        finished = true;
        break;
      }
    }
    if (finished) break;
  }

  return rows;
}
