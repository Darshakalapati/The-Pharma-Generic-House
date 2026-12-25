import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { TestList } from '@/components/public/test-list';
import { DiagnosticsBackground3D } from '@/components/public/diagnostics-background-3d';
import { DiagnosticsHowItWorks } from '@/components/public/diagnostics-how-it-works';
import { Rise } from '@/components/public/motion/scroll-reveal';
import { IMG } from '@/lib/images';
import { getDictionary, getLocale, t } from '@/lib/i18n';
import { getShopSettings } from '@/lib/settings';
import { testDayOf, testDayParams } from '@/lib/test-day';
import type { MedicalTest } from '@/lib/types';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title:
    'Lab Tests in Vijayawada — Sunday Walk-ins & Home Collection (ThyroCare associate) | The Pharma Generic House',
  description:
    'Lab tests at our Governerpeta shop or collected at your home. Sunday is test day for walk-ins; home collection runs the rest of the week. Associated with ThyroCare.',
  path: '/tests',
});

export default async function TestsPage({
  searchParams,
}: {
  searchParams?: { book?: string };
}) {
  const locale = getLocale();
  const dict = getDictionary(locale);
  const supabase = createClient();
  const [{ data }, settings] = await Promise.all([
    supabase
      .from('tests')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: true }),
    getShopSettings(),
  ]);
  // The walk-in window and technician time come from Settings, so this page
  // can never disagree with the home page about them.
  const testDayText = testDayParams(testDayOf(settings), locale);

  const tests: MedicalTest[] = data ?? [];

  return (
    <>
      <DiagnosticsBackground3D />

      <section className="pagehead lab">
        <div className="wrap">
          <p className="opener">{t(dict.diagnostics.sceneOpener, testDayText)}</p>
          <p className="kick">{dict.diagnostics.eyebrow}</p>
          <h1 className="h1">{dict.diagnostics.pageHeading}</h1>
        </div>
      </section>

      {/* Sunday Test Day, and how a test works */}
      <section className="panelw">
        <div className="panel labpanel">
          <div className="wrap">
            <div className="twocol">
              <div className="tx">
                <p className="eb">{dict.diagnostics.sundayEyebrow}</p>
                <h2 className="h2">{t(dict.diagnostics.sundayHeading, testDayText)}</h2>
                <p className="bd">{t(dict.diagnostics.sundayBody, testDayText)}</p>
                <div>
                  <Link href="#tests" className="btn white">
                    {dict.diagnostics.seeAllTests}
                    <ArrowRight className="i" aria-hidden />
                  </Link>
                </div>
              </div>
              <div className="ph">
                <Image
                  src={IMG.diagnostics.bloodTest}
                  alt="Lab samples being processed"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>
            </div>

            <DiagnosticsHowItWorks dict={dict} params={testDayText} />
          </div>
        </div>
      </section>

      {/* All tests */}
      <Rise as="section" id="tests" className="sec alltests">
        <div className="wrap">
          <div className="sechead">
            <div className="hk">
              <p className="kick">{dict.diagnostics.availableEyebrow}</p>
              <h2 className="h2">{dict.diagnostics.availableHeading}</h2>
            </div>
            <p className="lead">{dict.diagnostics.availableSub}</p>
          </div>

          <TestList tests={tests} openTestId={searchParams?.book} />
        </div>
      </Rise>

      {/* ThyroCare association */}
      <Rise as="section" className="panelw thyro">
        <div className="panel mint">
          <div className="wrap">
            <p className="kick">{dict.diagnostics.associatedWith}</p>
            <h2 className="h2">ThyroCare</h2>
            <p className="lead">{dict.diagnostics.thyroBody}</p>
          </div>
        </div>
      </Rise>
    </>
  );
}
