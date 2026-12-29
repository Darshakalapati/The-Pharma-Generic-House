import { SHOP_EMAIL, SHOP_PHONE } from '@/lib/constants';
import { getDictionary, getLocale } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Privacy Policy | The Pharma Generic House',
  description:
    'What The Pharma Generic House collects when you book an appointment, a lab test or send an enquiry — why we hold it, and how to have it removed.',
  path: '/privacy',
});

const UPDATED = '17 August 2026';

export default function PrivacyPage() {
  const dict = getDictionary(getLocale());
  return (
    <>
      <section className="pagehead">
        <div className="wrap">
          <p className="kick">{dict.legal.eyebrow}</p>
          <h1 className="h1">{dict.legal.privacyTitle}</h1>
          <p className="lead">Last updated: {UPDATED}</p>
          {dict.legal.teNotice && <p className="tenote">{dict.legal.teNotice}</p>}
        </div>
      </section>

      <section className="legalw">
        <div className="wrap">
          <div className="legal">
          <Block title="What we collect">
            <p>
              We only collect what you type into a form on this website. Depending on the
              form, that is your name, phone number, an optional email address, your age,
              an address when you ask for home sample collection, the message you write,
              the list of products you add to an enquiry, and, when you ask for a refill
              reminder, the date your medicines finish.
            </p>
            <p>
              We do not ask for and do not store medical records, prescriptions, or
              payment details on this website.
            </p>
          </Block>

          <Block title="Why we collect it">
            <p>
              Solely to reply to you and to fulfil what you asked for — confirming an
              appointment, arranging a lab test, checking whether a medicine is in stock,
              reminding you about a refill you asked us to remember, or answering a
              message. We do not sell it, rent it, or use it for
              advertising.
            </p>
          </Block>

          <Block title="Where it is stored">
            <p>
              Form submissions are stored in our database, hosted by Supabase. Access is
              limited to the shop.
            </p>
          </Block>

          <Block title="WhatsApp, maps, and reviews">
            <p>
              Buttons marked WhatsApp open WhatsApp on your own device with a message
              already typed. Nothing is sent until you press send, and we receive only
              what you choose to send.
            </p>
            <p>
              The contact page embeds a Google Maps view of the shop, and some pages link
              to our Google reviews. Google may set its own cookies and collect data when
              those load — that is governed by Google&apos;s privacy policy, not ours.
            </p>
          </Block>

          <Block title="Cookies and local storage">
            <p>
              We use no advertising or tracking cookies. Your browser&apos;s local storage
              holds two things: the enquiry list you build while browsing products, and a
              note of which announcement banner you have dismissed. Both stay on your
              device and can be cleared at any time from your browser settings.
            </p>
          </Block>

          <Block title="Payments">
            <p>
              No payments are taken on this website. Anything you buy is paid for at the
              shop.
            </p>
          </Block>

          <Block title="Keeping and deleting your information">
            <p>
              We keep enquiries and bookings for as long as we need them to serve you and
              to keep our own records. If you want your information removed, message or
              call us and we will delete it.
            </p>
          </Block>

          <Block title="Contact">
            <p>
              Questions about this policy, or a request to delete your information:{' '}
              <a href={`mailto:${SHOP_EMAIL}`}>
                {SHOP_EMAIL}
              </a>{' '}
              or {SHOP_PHONE}.
            </p>
          </Block>

          <Block title="Governing law">
            <p>This policy is governed by the laws of India.</p>
          </Block>
          </div>
        </div>
      </section>
    </>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2>{title}</h2>
      {children}
    </div>
  );
}
