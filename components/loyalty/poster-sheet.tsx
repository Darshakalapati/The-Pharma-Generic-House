import Image from 'next/image';
import {
  FRIEND_PERCENT,
  LOYALTY_DISCOUNT_PERCENT,
  REFERRER_PERCENT,
  STREAK_MONTHS,
} from '@/lib/loyalty';
import { cardStrings, fill } from '@/lib/loyalty-i18n';

const SERIF = { fontFamily: 'var(--font-fraunces), serif' } as const;
const TE_SERIF = { fontFamily: 'var(--font-noto-serif-telugu), serif' } as const;
const TE_SANS = { fontFamily: 'var(--font-noto-sans-telugu), sans-serif' } as const;

/**
 * The A4 sheet for the counter, in English and Telugu together: the offer as
 * the headline, the code to scan inside a plum block in the card's own look,
 * the three steps, and the two rules in small print. `qr` is the code's SVG.
 *
 * It asks the printer to keep its colours (print-color-adjust), because
 * browsers leave backgrounds out of a print by default.
 */
export function PosterSheet({ qr }: { qr: string }) {
  const en = cardStrings('en');
  const te = cardStrings('te');
  const numbers = { pct: LOYALTY_DISCOUNT_PERCENT, total: STREAK_MONTHS };
  const invite = { friend: FRIEND_PERCENT, you: REFERRER_PERCENT };
  const steps: [string, string][] = [
    [en.posterStep1, te.posterStep1],
    [en.posterStep2, te.posterStep2],
    [en.posterStep3, te.posterStep3],
  ];

  return (
    <article
      className="mx-auto flex h-[297mm] w-[210mm] flex-col bg-white px-[16mm] pb-[14mm] pt-[16mm] text-plum-deep shadow-elevated print:shadow-none"
      style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
    >
      <div className="flex items-center justify-center gap-3">
        <Image src="/logo.png" alt="" width={491} height={498} className="h-[13mm] w-auto" priority />
        <p className="text-[20pt] font-medium tracking-[-0.01em]" style={SERIF}>
          The Pharma Generic House
        </p>
      </div>

      <div className="mt-[10mm] text-center">
        <p className="text-[12pt] font-semibold text-plum">
          <span className="uppercase tracking-[0.16em]">{en.joinEyebrow}</span>
          <span className="mx-[3mm] text-plum-soft">·</span>
          <span lang="te" style={TE_SANS}>
            {te.joinEyebrow}
          </span>
        </p>
        <h1 className="mt-[4mm] text-[44pt] font-medium leading-[1.04] tracking-[-0.02em] text-plum-deep" style={SERIF}>
          {fill(en.joinOffer1, numbers)}
          <br />
          {fill(en.joinOffer2, numbers)}
        </h1>
        <p lang="te" className="mt-[4mm] text-[20pt] font-medium leading-[1.3] text-plum" style={TE_SERIF}>
          {fill(te.joinOffer1, numbers)} {fill(te.joinOffer2, numbers)}
        </p>
      </div>

      {/* The code, on a plum block like the card itself. */}
      <div className="mt-[9mm] flex items-center gap-[9mm] rounded-[7mm] bg-plum-deep p-[9mm] text-bg">
        <div className="shrink-0 rounded-[4mm] bg-white p-[4mm]">
          <div
            className="h-[62mm] w-[62mm] [&_svg]:h-full [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qr }}
          />
        </div>
        <div className="min-w-0">
          <p className="text-balance text-[25pt] font-medium leading-[1.1] tracking-[-0.015em]" style={SERIF}>
            {en.posterScan}
          </p>
          <p lang="te" className="text-balance mt-[2.5mm] text-[16pt] font-medium leading-[1.3]" style={TE_SERIF}>
            {te.posterScan}
          </p>
          <p className="text-balance mt-[6mm] text-[11.5pt] leading-snug text-[#E3D3DE]">{en.posterAnyPhone}</p>
          <p lang="te" className="text-balance mt-[1mm] text-[11.5pt] leading-snug text-[#E3D3DE]" style={TE_SANS}>
            {te.posterAnyPhone}
          </p>
        </div>
      </div>

      <ol className="mt-[9mm] grid grid-cols-3 gap-[6mm]">
        {steps.map(([english, telugu], i) => (
          <li key={english} className="flex items-start gap-[3mm]">
            <span className="grid h-[9mm] w-[9mm] shrink-0 place-items-center rounded-full bg-plum-deep text-[13pt] font-semibold text-bg">
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-balance text-[12pt] font-semibold leading-snug">{english}</span>
              <span lang="te" className="mt-[1mm] block text-balance text-[11pt] leading-snug text-plum" style={TE_SANS}>
                {telugu}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-auto grid grid-cols-2 gap-[9mm] border-t border-plum-deep/25 pt-[7mm]">
        <div>
          <p className="text-[14pt] font-medium" style={SERIF}>
            {en.inviteTitle}
          </p>
          <p className="text-balance mt-[1.5mm] text-[10.5pt] leading-snug text-plum">{fill(en.inviteBody, invite)}</p>
          <p lang="te" className="text-balance mt-[2mm] text-[10.5pt] leading-snug text-plum" style={TE_SANS}>
            {fill(te.inviteBody, invite)}
          </p>
        </div>
        <div>
          <p className="text-[14pt] font-medium" style={SERIF}>
            {en.posterMonthTitle}
          </p>
          <p className="text-balance mt-[1.5mm] text-[10.5pt] leading-snug text-plum">{en.posterMonthBody}</p>
          <p lang="te" className="text-balance mt-[2mm] text-[10.5pt] leading-snug text-plum" style={TE_SANS}>
            {te.posterMonthBody}
          </p>
        </div>
      </div>
    </article>
  );
}
