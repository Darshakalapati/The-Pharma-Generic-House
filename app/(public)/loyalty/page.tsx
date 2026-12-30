import Link from 'next/link';
import { getDictionary, getLocale } from '@/lib/i18n';
import { cardStrings, fill } from '@/lib/loyalty-i18n';
import { LOYALTY_DISCOUNT_PERCENT, STREAK_MONTHS, joinPath } from '@/lib/loyalty';
import { qrSvg } from '@/lib/qr';
import { pageMetadata, SITE_URL } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Free Loyalty Card on Your Phone | The Pharma Generic House',
  description: `A free loyalty card from The Pharma Generic House, Vijayawada. Buy your monthly generic medicines here ${STREAK_MONTHS} months in a row and the next 2 months are ${LOYALTY_DISCOUNT_PERCENT}% off.`,
  path: '/loyalty',
});

/** The sample card shows a member three months in. */
const SAMPLE_MONTHS = 3;
const SAMPLE_CODE = 'RAVIK4821';
const RING = 2 * Math.PI * 32;

/**
 * What the loyalty card is, with a sample of it, and the way in. The card
 * itself and the sign-up form live on their own pages (/card and /join); this
 * page only introduces them, in the website's own look.
 */
export default async function LoyaltyPage() {
  const locale = getLocale();
  const dict = getDictionary(locale);
  const s = cardStrings(locale);
  const numbers = { pct: LOYALTY_DISCOUNT_PERCENT, total: STREAK_MONTHS };
  // The sample's code opens the sign-up page, so scanning it is still useful.
  const qr = await qrSvg(`${SITE_URL}${joinPath()}`);
  const done = (SAMPLE_MONTHS / STREAK_MONTHS) * RING;

  return (
    <section className="panelw loyal">
      <div className="panel lilac">
        <div className="wrap">
          <div className="sample">
            <div className="pass" role="img" aria-label={dict.fresh.sampleCardAria}>
              <div className="pass-top">
                <div className="pass-row">
                  <div className="who">
                    <div className="pass-name">{dict.fresh.sampleName}</div>
                    <div className="pass-level">{s.levelPlum}</div>
                  </div>
                  <div className="pring">
                    <svg viewBox="0 0 76 76" aria-hidden="true">
                      <circle
                        cx="38"
                        cy="38"
                        r="32"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeOpacity="0.2"
                        strokeWidth="7"
                      />
                      <circle
                        cx="38"
                        cy="38"
                        r="32"
                        fill="none"
                        stroke="#FAF6F0"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={`${done.toFixed(1)} ${RING.toFixed(1)}`}
                        transform="rotate(-90 38 38)"
                      />
                    </svg>
                    <p>
                      <span>
                        {SAMPLE_MONTHS}
                        <i>/{STREAK_MONTHS}</i>
                      </span>
                    </p>
                  </div>
                </div>
                <p className="pass-status">
                  <b>{fill(s.moreMany, { left: STREAK_MONTHS - SAMPLE_MONTHS })}</b>{' '}
                  {fill(s.thenDiscount, numbers)}
                </p>
              </div>
              <div className="tear" aria-hidden="true">
                <span />
                <span />
              </div>
              <div className="pass-qr">
                <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
                <div className="tx">
                  <p className="a">{s.showAtCounterShort}</p>
                  <p className="b">{s.qrEnlarge}</p>
                  <p className="c">{s.friendCode}</p>
                  <p className="d">{SAMPLE_CODE}</p>
                </div>
              </div>
            </div>
            <p className="cap">{dict.fresh.sampleCardNote}</p>
          </div>

          <div className="tx">
            <p className="kick">{s.joinEyebrow}</p>
            <h1 className="h1">{s.joinTitle}.</h1>
            <p className="lead">{fill(s.joinBulletStreak, numbers)}</p>
            <p className="lead">{s.joinBulletFriends}</p>
            <div className="go">
              <Link href={joinPath()} className="btn plum">
                {s.formSubmit}
              </Link>
              <span>{dict.fresh.cardFinePrint}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
