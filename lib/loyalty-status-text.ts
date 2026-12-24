import { LOYALTY_DISCOUNT_PERCENT, STREAK_MONTHS, type CardStatus } from './loyalty';
import { fill, type CardStrings } from './loyalty-i18n';

/**
 * Where this month stands. `title` and `detail` are the two lines on the
 * Rewards tab; `lead` and `rest` are the same thing as one sentence pair on
 * the passbook, a bold lead and then the rest.
 */
export function statusText(status: CardStatus, s: CardStrings): { title: string; detail: string; lead: string; rest: string } {
  const pct = LOYALTY_DISCOUNT_PERCENT;
  const n = status.thisMonthPosition;
  const stop = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
  const plain = (title: string, detail: string) => ({ title, detail, lead: stop(title), rest: detail });

  if (status.thisMonthDiscount > 0) {
    return plain(
      fill(status.state === 'done' ? s.discountDoneTitle : s.discountDueTitle, { pct }),
      fill(status.state === 'done' ? s.discountDoneDetail : s.discountDueDetail, { pct, n })
    );
  }
  if (status.state === 'done') {
    const left = STREAK_MONTHS - n;
    const title = fill(s.doneTitle, { n, total: STREAK_MONTHS });
    if (left === 0) return plain(title, fill(s.doneNextDiscount, { pct }));
    // The ring already says how many months are done, so the passbook leads
    // with how many are left.
    const lead = left === 1 ? s.moreOne : fill(s.moreMany, { left });
    const rest = fill(s.thenDiscount, { pct });
    return { title, detail: `${lead} ${rest}`, lead, rest };
  }
  if (status.state === 'due') return plain(fill(s.dueTitle, { n }), s.dueDetail);
  return plain(
    status.streakBroken ? s.startAgainTitle : fill(s.startTitle, { total: STREAK_MONTHS }),
    status.streakBroken ? s.brokenDetail : s.startDetail
  );
}
