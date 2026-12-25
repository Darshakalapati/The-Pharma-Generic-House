import { createClient } from '@/lib/supabase/server';
import { getDictionary, getLocale } from '@/lib/i18n';
import type { Video } from '@/lib/types';
import { VideoCarousel } from './video-carousel';
import { Rise } from '@/components/public/motion/scroll-reveal';

export async function VideoTestimonials() {
  const dict = getDictionary(getLocale());
  const supabase = createClient();
  const { data } = await supabase
    .from('videos')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  const videos = (data as Video[] | null) ?? [];

  // Hide the entire section when there are no active videos.
  if (videos.length === 0) return null;

  return (
    <Rise as="section" className="sec t0 s-list">
      <div className="wrap">
        <div className="sechead">
          <div className="hk">
            <p className="kick">{dict.videos.eyebrow}</p>
            <h2 className="h2">{dict.videos.heading}</h2>
          </div>
          <p className="lead">{dict.videos.sub}</p>
        </div>
        <VideoCarousel videos={videos} />
      </div>
    </Rise>
  );
}
