import { createClient } from '@/lib/supabase/server';
import { getShopSettings } from '@/lib/settings';
import { getDictionary, getLocale } from '@/lib/i18n';
import { DoctorList } from '@/components/public/doctor-list';
import type { Doctor } from '@/lib/types';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title:
    'Doctor Consultations in Vijayawada — Physician, Physiotherapy, Homeopathy, Nadi | The Pharma Generic House',
  description:
    'Book a consultation at our Governerpeta pharmacy — general physician, physiotherapy, homeopathy and Nadi. Pick a slot online or confirm on WhatsApp.',
  path: '/doctors',
});

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams?: { book?: string; date?: string; time?: string };
}) {
  const dict = getDictionary(getLocale());
  const supabase = createClient();
  const settings = await getShopSettings();

  const { data } = await supabase
    .from('doctors')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  const doctors: Doctor[] = data ?? [];

  return (
    <>
      <section className="pagehead">
        <div className="wrap">
          <p className="kick">{dict.doctors.pageEyebrow}</p>
          <h1 className="h1">{dict.doctors.pageHeading}</h1>
          <p className="lead">{dict.doctors.pageSub}</p>
        </div>
      </section>

      <section className="doclist">
        <div className="wrap">
          <DoctorList
            doctors={doctors}
            whatsappNumber={settings.shop_whatsapp}
            openDoctorId={searchParams?.book}
            openDate={searchParams?.date}
            openTime={searchParams?.time}
          />
        </div>
      </section>
    </>
  );
}
