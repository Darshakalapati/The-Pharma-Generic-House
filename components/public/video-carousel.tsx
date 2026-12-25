'use client';

import * as React from 'react';
import { Play } from 'lucide-react';
import { extractYouTubeId, youtubeThumbnailUrl, formatTitle } from '@/lib/utils';
import dynamic from 'next/dynamic';

/**
 * Split out of the first-load bundle. Left permanently rendered rather than
 * gated on `active`: the modal fades itself out on close, and unmounting it
 * would replace that with a hard cut.
 */
const VideoPlayerModal = dynamic(
  () => import('./video-player-modal').then((m) => m.VideoPlayerModal),
  { ssr: false, loading: () => null }
);
import { useT } from './i18n/language-provider';
import type { Video } from '@/lib/types';

/** The shop's videos as a grid of upright cards. A click plays one in the player. */
export function VideoCarousel({ videos }: { videos: Video[] }) {
  const [active, setActive] = React.useState<Video | null>(null);

  return (
    <>
      <div className="vids">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} onPlay={() => setActive(v)} />
        ))}
      </div>
      <VideoPlayerModal video={active} onClose={() => setActive(null)} />
    </>
  );
}

function VideoCard({ video, onPlay }: { video: Video; onPlay: () => void }) {
  const { dict } = useT();
  const thumb = resolveThumbnail(video);
  return (
    <article className="vid">
      <button
        type="button"
        className="frame"
        onClick={onPlay}
        aria-label={`${dict.videos.playAria}: ${video.title}`}
      >
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt={video.title} loading="lazy" decoding="async" />
        ) : (
          video.video_source === 'upload' && <VideoFrameCover src={video.video_url} />
        )}
        {/* The only thing allowed over an image anywhere on the site: the play control. */}
        <span className="play" aria-hidden>
          <Play className="i" fill="currentColor" />
        </span>
      </button>
      <span className="k">
        {video.video_type === 'testimonial'
          ? dict.videos.customerStory
          : video.video_type === 'review'
            ? dict.videos.product
            : dict.videos.shopUpdate}
      </span>
      <b>{formatTitle(video.customer_name || video.title)}</b>
      {video.description && <span className="d">{video.description}</span>}
    </article>
  );
}

function VideoFrameCover({ src }: { src: string }) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [near, setNear] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || near) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  return (
    <div ref={ref} className="cover">
      {near && (
        <video
          src={src.includes('#') ? src : `${src}#t=0.5`}
          preload="metadata"
          muted
          playsInline
          tabIndex={-1}
          aria-hidden
        />
      )}
    </div>
  );
}

function resolveThumbnail(v: Video): string | null {
  if (v.thumbnail_url) return v.thumbnail_url;
  if (v.video_source === 'youtube') {
    const id = extractYouTubeId(v.video_url);
    if (id) return youtubeThumbnailUrl(id);
  }
  return null;
}
