import { socialMetadata } from '@/lib/social-metadata';
import { InfoPage } from '@/components/info-page';
export const metadata = {
  title: 'How we verify scholarships',
  description:
    'Understand official-link checks, eligibility evidence and financial transparency at Scholara.',
  alternates: { canonical: '/how-we-verify' },
  ...socialMetadata({
    title: 'How we verify scholarships',
    description:
      'Understand official-link checks, eligibility evidence and financial transparency at Scholara.',
    url: '/how-we-verify',
  }),
};
export default function Verify() {
  return (
    <InfoPage
      eyebrow="Our editorial standards"
      title="Trust starts with the source."
      intro="Here is what our labels mean—and what to check before you apply."
    >
      <section>
        <h2>01 / Official sources first</h2>
        <p>
          Listings include a direct provider URL and source information. Our
          publishing workflow combines structured extraction with editorial
          review. Automated drafts normally wait in moderation.
        </p>
      </section>
      <section>
        <h2>02 / A timestamp, not a promise</h2>
        <p>
          “Verified Official Link” means a successful availability check was
          recorded at the date shown. It does not guarantee an award or
          unchanged requirements. If a later check fails, we show that failure
          instead. Confirm the provider’s current terms before applying.
        </p>
      </section>
      <section>
        <h2>03 / The full cost picture</h2>
        <p>
          Covered items and out-of-pocket costs appear separately. Unknown costs
          are not zero: “Not specified” means you should check the official
          source, including visa, travel, application and insurance costs.
        </p>
      </section>
      <section>
        <h2>04 / Clear eligibility</h2>
        <p>
          Worldwide, continent and country scopes help you filter opportunities.
          Any recorded exclusion takes priority. English alternatives and other
          requirements are shown where specified.
        </p>
      </section>
      <section>
        <h2>05 / Clearly marked previews</h2>
        <p>
          Preview listings are fictional examples, not opportunities. They
          remain marked “Preview” even after the Preview Mode banner is
          dismissed, have no application button and are excluded from search
          indexing and the sitemap.
        </p>
      </section>
      <section>
        <h2>06 / Closed applications</h2>
        <p>
          Discovery hides expired deadlines. Closed pages remain available for
          reference for 30 days, then return a gone response.
        </p>
      </section>
    </InfoPage>
  );
}
