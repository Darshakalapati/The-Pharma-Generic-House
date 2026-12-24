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
