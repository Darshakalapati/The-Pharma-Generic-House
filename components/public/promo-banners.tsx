import { createClient } from '@/lib/supabase/server';
import { PromoBannerCarousel } from './promo-banner-carousel';
import { Rise } from '@/components/public/motion/scroll-reveal';
import type { PromoBanner } from '@/lib/types';

/** Offer banners managed in the admin panel. Nothing is drawn when none is active. */
export async function PromoBanners() {
  const supabase = createClient();
  const { data } = await supabase
    .from('promo_banners')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  const banners = (data as PromoBanner[] | null) ?? [];

  if (banners.length === 0) return null;

  return (
    <Rise as="section" className="sec s-promo">
      <PromoBannerCarousel banners={banners} />
    </Rise>
  );
}
