import { createClient } from '@/lib/supabase/server';
import { getShopSettings } from '@/lib/settings';
import { getDictionary, getLocale } from '@/lib/i18n';
import { GOOGLE_REVIEWS_URL } from '@/lib/constants';
import { ReviewCard } from './review-card';
import { Rise } from '@/components/public/motion/scroll-reveal';
import type { Review } from '@/lib/types';

export async function CustomerReviews() {
  const supabase = createClient();
  const dict = getDictionary(getLocale());
  const settings = await getShopSettings();
  const { data } = await supabase
    .from('reviews')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  const reviews = (data as Review[] | null) ?? [];

  // Hide the entire section when there are no active reviews.
  if (reviews.length === 0) return null;

  const hasRating = settings.google_rating != null && settings.google_review_count != null;

  return (
    <Rise as="section" className="sec t0 s-list s-reviews">
      <div className="wrap">
        <div className="sechead">
          <div className="hk">
            <p className="kick">{dict.reviews.eyebrow}</p>
            <h2 className="h2">{dict.reviews.heading}</h2>
            <p className="lead">{dict.reviews.sub}</p>
          </div>
          {hasRating && (
            <span className="gpill">
              <b>{settings.google_rating!.toFixed(1)}</b>
              {settings.google_review_count!.toLocaleString('en-IN')} {dict.reviews.reviewsOnGoogle}
            </span>
          )}
        </div>

        <div className={reviews.length === 1 ? 'g1' : 'g4'}>
          {reviews.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </div>

        <div className="more">
          <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" className="tlink">
            {dict.reviews.readAll}
          </a>
        </div>
      </div>
    </Rise>
  );
}
