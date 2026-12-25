'use client';

import * as React from 'react';
import { Star } from 'lucide-react';
import { cn, formatReviewDate } from '@/lib/utils';
import type { Review } from '@/lib/types';

// Show a "Read more" toggle for reviews that are likely to overflow ~5 lines.
// Heuristic by character length so we don't need DOM measurement.
const EXPAND_THRESHOLD = 240;

export function ReviewCard({ review }: { review: Review }) {
  const [expanded, setExpanded] = React.useState(false);
  const long = review.review_text.length > EXPAND_THRESHOLD;

  return (
    <figure className="rev">
      <div className="top">
        <span className="stars" role="img" aria-label={`${review.stars} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} aria-hidden className={cn('i', n <= review.stars ? 'full' : 'none')} />
          ))}
        </span>
        <span className="gtag">
          <Star aria-hidden className="i full" />
          Google
        </span>
      </div>

      <blockquote className={cn(!expanded && long && 'clamp')}>{review.review_text}</blockquote>
      {long && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="tlink sm">
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}

      <figcaption>
        <b>{review.customer_name}</b>
        <span aria-hidden> · </span>
        {formatReviewDate(review.review_date_label)}
      </figcaption>
    </figure>
  );
}
