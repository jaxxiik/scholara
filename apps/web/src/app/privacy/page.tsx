import { socialMetadata } from '@/lib/social-metadata';
import { InfoPage } from '@/components/info-page';
export const metadata = {
  title: 'Privacy Policy',
  description:
    'How Scholara handles essential storage, optional anonymous activity counts and staff information.',
  alternates: { canonical: '/privacy' },
  ...socialMetadata({
    title: 'Scholara Privacy Policy',
    description:
      'How Scholara handles essential storage, optional anonymous activity counts and staff information.',
    url: '/privacy',
  }),
};
export default function Privacy() {
  return (
    <InfoPage
      eyebrow="Privacy & your choices"
      title="Your next chapter. Your data."
      intro="This policy explains the storage and information used by the current Scholara service. Last updated 10 December 2026."
    >
      <section>
        <h2>Who to contact</h2>
        <p>
          The Scholara team operates this website. For privacy questions,
          corrections or requests, contact us on{' '}
          <a
            href="https://wa.me/905078145939"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp at +90 507 814 5939
          </a>
          . Do not send passwords or identity documents in an initial message.
        </p>
      </section>
      <section>
        <h2>Browsing and scholarship information</h2>
        <p>
          You can browse public listings without creating an account. Search
          filters are carried in the page URL; share a filtered URL only if you
          want to share those preferences. We do not collect student application
          documents through this website.
        </p>
      </section>
      <section>
        <h2>Essential cookies and browser storage</h2>
        <p>
          Staff sign-in uses a secure, HTTP-only session cookie that expires
          after 30 minutes. Document checklist progress, your privacy choice and
          the dismissed preview notice use browser storage. Checklist and
          consent data remain until you clear them or update your choice;
          preview dismissal lasts for the browser tab session. These features do
          not require optional analytics permission.
        </p>
      </section>
      <section>
        <h2>Scholarship email subscriptions</h2>
        <p>
          Subscribing is optional. We store your full name, email address,
          consent request time and confirmation status to send newly published
          scholarship posts. Confirm your email before notifications begin.
          Every message includes an unsubscribe link. Unsubscribing suppresses
          further messages; your contact and delivery records remain for
          suppression and operational review until removed on request. This does
          not create a student account.
        </p>
        <p>
          Live email is delivered by Resend when configured. In explicitly
          enabled local dry-run mode, no email is sent: the API console prints
          the recipient, message and confirmation links for testing. Do not use
          real visitor data in shared preview logs. Production without email
          configuration disables new subscriptions. The subscription invitation
          appears after one minute of visible browsing; only elapsed time and a
          dismissal expiry are stored in your browser, never your name or email.
        </p>
      </section>
      <section id="cookie-preferences">
        <h2>Optional anonymous activity counts</h2>
        <p>
          Optional activity recording is off until you choose Accept All or
          enable it in Cookie Preferences. When enabled, we record scholarship
          views and official-link clicks, the scholarship identifier, event time
          and a coarse country code if available from trusted hosting headers.
          These event records contain no IP address, account identifier or
          advertising identifier. Choosing Essential Only prevents new optional
          events; it does not retroactively remove anonymous records already
          recorded.
        </p>
        <a
          className="button secondary"
          href="#cookie-preferences"
          data-cookie-preferences
        >
          Cookie Preferences
        </a>
      </section>
      <section>
        <h2>Staff and operational data</h2>
        <p>
          Staff accounts store a name, email address, password hash, role,
          access status and login timestamps. Server request logs support
          reliability and security, including request method, route, status and
          a random request identifier. We avoid logging passwords, cookies,
          source text and secret keys. Our hosting providers may maintain their
          own operational logs.
        </p>
      </section>
      <section>
        <h2>Service providers and external links</h2>
        <p>
          Hosting and database providers process the information needed to run
          the service. Staff AI extraction sends the supplied scholarship source
          text and source URL to the configured Google Gemini or Groq service.
          The optional Ask Scholara AI assistant sends your current question and
          up to three previous questions, selected public scholarship
          references, bounded published scholarship details, public site
          guidance and relevant published FAQs to the configured Google Gemini
          or Groq service to interpret searches and write conversational
          answers. Scholarship records and FAQs supply the displayed answers;
          staff accounts and private inquiries are never assistant context.
          Chats remain in page memory, are not saved by Scholara, and disappear
          when closed or refreshed. Provider retention is governed by the
          selected provider’s policies. Do not submit personal details,
          passwords or documents. Official scholarship portals and WhatsApp are
          separate services with their own privacy practices; their policies
          apply when you follow those links. No advertising or social tracking
          scripts are currently loaded by Scholara.
        </p>
      </section>
      <section>
        <h2>Retention and security</h2>
        <p>
          Inquiry names, email addresses, messages and resolution status are
          stored for administrator support review. Staff and publishing records
          are retained while needed to operate the service. Anonymous activity
          records remain until removed by site administration; an automatic
          deletion schedule is not currently configured. We use access controls
          and encrypted connections where configured, but no online service can
          promise absolute security. Browser-local information can be removed
          through your browser settings.
        </p>
      </section>
      <section>
        <h2>Your choices and requests</h2>
        <p>
          You may change optional activity preferences at any time, clear
          browser-local data, or contact us about information associated with
          you. Because activity records do not identify you, we may be unable to
          link a particular anonymous event to your request. Tell us if you
          believe personal information has been included in a scholarship
          listing so we can review it.
        </p>
      </section>
      <section>
        <h2>Policy updates</h2>
        <p>
          We will update this page when the service’s data practices change. New
          optional tracking categories will require a new choice before they are
          used.
        </p>
      </section>
    </InfoPage>
  );
}
