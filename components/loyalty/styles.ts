/**
 * Shared looks for the loyalty card: a cream page with everything else in
 * plum. Plain strings, so server and client components can both use them.
 */

/** A quiet plum-tinted box: the two info tiles, and every section on the other tabs. */
export const TILE = 'rounded-[1.125rem] border border-plum-deep/15 bg-plum-deep/[0.06]';

/** The main action on a screen. */
export const PRIMARY_BUTTON =
  'inline-flex min-h-[3.375rem] w-full items-center justify-center gap-2.5 rounded-2xl bg-plum px-4 py-2.5 text-[1rem] font-semibold text-bg active:bg-plum-deep disabled:opacity-60';

/** Latin names stay in the brand serif; a name typed in Telugu falls through to the Telugu serif. */
export const NAME_FONT = { fontFamily: 'var(--font-fraunces), var(--font-noto-serif-telugu), serif' } as const;

/**
 * Width of each letter of the brand serif at weight 500, in hundredths of the
 * type size (measured in the browser).
 */
const SERIF_WIDTH: Record<string, number> = {
  a: 54, b: 58, c: 50, d: 59, e: 51, f: 37, g: 55, h: 61, i: 29, j: 29, k: 58, l: 29, m: 93,
  n: 61, o: 57, p: 60, q: 58, r: 45, s: 46, t: 36, u: 60, v: 55, w: 81, x: 52, y: 55, z: 47,
  A: 71, B: 68, C: 68, D: 77, E: 64, F: 58, G: 74, H: 81, I: 37, J: 47, K: 76, L: 60, M: 89,
  N: 76, O: 77, P: 66, Q: 78, R: 71, S: 58, T: 67, U: 72, V: 69, W: 103, X: 71, Y: 67, Z: 62,
};

/** Roughly how wide a word is when set in the name type, as a multiple of the type size. */
function wordWidth(word: string): number {
  let hundredths = 0;
  for (const ch of word) {
    if (SERIF_WIDTH[ch] !== undefined) hundredths += SERIF_WIDTH[ch];
    else if (/\p{M}/u.test(ch)) hundredths += 0; // vowel signs and other marks sit on their letter
    else if (/[\x20-\x7e]/.test(ch)) hundredths += /\d/.test(ch) ? 60 : 30; // digits; dots, hyphens
    else hundredths += 80; // a Telugu (or other) letter
  }
  return hundredths / 100;
}

/**
 * The size of the member's name on the passbook. Like the name on a bank
 * card: as large as the design allows, and smaller only as far as it takes
 * for the longest word to stay in one piece beside the months ring. Long
 * names wrap between words, never inside one.
 *
 * 11rem is everything else on that row (the page's and the passbook's side
 * padding, the ring, and the gap to it), so the rule also holds on a narrow
 * phone. Below 0.8125rem the type stops shrinking and a word may break; that
 * takes a fifteen-letter word in capitals on the narrowest phones.
 */
export function nameSize(name: string): { fontSize: string } {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = [...name.trim()].filter((ch) => !/\p{M}/u.test(ch)).length;
  const largest = letters <= 16 ? 1.875 : letters <= 26 ? 1.625 : 1.4375;
  // 7% spare, for letters that sit a little wider than measured.
  const widest = Math.max(1, ...words.map(wordWidth)) * 1.07;
  return { fontSize: `clamp(0.8125rem, calc((min(100vw, 28rem) - 11rem) / ${widest.toFixed(2)}), ${largest}rem)` };
}
