import { Rise } from '@/components/public/motion/scroll-reveal';
import { KenBurnsPhoto } from '@/components/public/ken-burns-photo';
import type { FamilyMember } from '@/lib/types';
import type { Dictionary } from '@/lib/i18n/types';

const PORTRAIT_CYCLE_MS = 30000;
const PORTRAIT_ZOOM = 1.05;

/**
 * Shown when `family_members` is empty or unreachable (migration 0010 not yet
 * applied), so the section reads correctly on a fresh database. Migration 0010
 * seeds exactly this content.
 */
const FALLBACK: Pick<FamilyMember, 'name' | 'role' | 'bio' | 'quote_text' | 'quote_attribution'> = {
  name: 'Uma Shankar Alapati',
  role: 'Founder',
  bio: 'Uma Shankar Alapati brings over 27 years of medical experience and years of running The Pharma Generic House. He built the pharmacy to translate that experience into something Vijayawada families could rely on — trusted medicines, personal advice, and honest care. Every prescription he fills carries that experience behind it. That is why customers come back, and why they bring their neighbours.',
  quote_text: 'We don’t sell medicines. We sell healing.',
  quote_attribution: 'Uma Shankar Alapati',
};

export function FamilyStory({
  member,
  dict,
}: {
  member: FamilyMember | null;
  dict: Dictionary;
}) {
  const name = member?.name?.trim() || FALLBACK.name;
  const bio = member?.bio?.trim() || FALLBACK.bio;
  const photo = member?.photo_url?.trim() || null;

  // The pull-quote only appears for the member flagged as the featured quote —
  // and only if they actually have one written.
  const quote =
    member == null
      ? FALLBACK.quote_text
      : member.is_featured_quote
        ? member.quote_text?.trim() || null
        : null;
  const attribution =
    member == null
      ? FALLBACK.quote_attribution
      : member.quote_attribution?.trim() || member.name;

  return (
    <Rise as="section" className="panelw">
      <div className="panel lilac s-story">
        <div className="wrap">
          {photo ? (
            <div className="ph p pic">
              <KenBurnsPhoto
                slides={[{ id: member?.id ?? 'portrait', image_url: photo, alt_text: name }]}
                cycleMs={PORTRAIT_CYCLE_MS}
                zoomScale={PORTRAIT_ZOOM}
                fallbackAlt={name}
                sizes="(max-width: 768px) 100vw, 340px"
              />
            </div>
          ) : (
            <div className="slot p pic">{dict.founder.photoComingSoon}</div>
          )}

          <div className="tx">
            <p className="kick">{dict.founder.eyebrow}</p>
            <h2 className="h2">{dict.founder.heading}</h2>
            <p className="lead">{dict.founder.subhead}</p>
            <p className="bio">{bio}</p>

            {quote && (
              <figure>
                <blockquote className="quote">&ldquo;{quote}&rdquo;</blockquote>
                <figcaption>{attribution}</figcaption>
              </figure>
            )}

            <p className="close">{dict.founder.closingLine}</p>
          </div>
        </div>
      </div>
    </Rise>
  );
}
