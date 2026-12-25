'use client';

import * as React from 'react';
import { useT } from './i18n/language-provider';
import { X } from 'lucide-react';
import { extractYouTubeId, youtubeEmbedUrl, instagramEmbedUrl } from '@/lib/utils';
import type { Video } from '@/lib/types';

interface Props {
  video: Video | null;
  onClose: () => void;
}

/**
 * Lightbox player. YouTube + Instagram render iframes; uploaded files use
 * the native HTML5 <video> element with controls.
 */
export function VideoPlayerModal({ video, onClose }: Props) {
  const { dict } = useT();
  const open = !!video;

  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!video) return null;

  return (
    <div id="vid" onClick={onClose} role="dialog" aria-modal="true" aria-label={video.title}>
      <button type="button" className="vx" onClick={onClose} aria-label={dict.videos.closeAria}>
        <X className="i" aria-hidden />
      </button>

      <div className="vwrap" onClick={(e) => e.stopPropagation()}>
        <PlayerInner video={video} />
      </div>
    </div>
  );
}

function PlayerInner({ video }: { video: Video }) {
  if (video.video_source === 'youtube') {
    const id = extractYouTubeId(video.video_url);
    if (!id) return <FallbackLink video={video} />;
    return (
      <div className="vbox wide">
        <iframe
          src={youtubeEmbedUrl(id)}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (video.video_source === 'instagram') {
    const embed = instagramEmbedUrl(video.video_url);
    return (
      <div className="vbox">
        <iframe
          src={embed}
          title={video.title}
          scrolling="no"
          allow="encrypted-media"
          allowTransparency
        />
      </div>
    );
  }

  // Direct upload — HTML5 video
  return (
    <div className="vbox fit">
      <video
        src={video.video_url}
        controls
        autoPlay
        playsInline
        poster={video.thumbnail_url ?? undefined}
      />
    </div>
  );
}

function FallbackLink({ video }: { video: Video }) {
  const { dict } = useT();
  return (
    <div className="vfail">
      <p>{dict.videos.loadError}</p>
      <a
        href={video.video_url}
        target="_blank"
        rel="noopener noreferrer"
        className="tlink"
      >
        Open in a new tab →
      </a>
    </div>
  );
}
