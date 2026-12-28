import { socialMetadata } from '@/lib/social-metadata';
import Link from 'next/link';
import { InfoPage } from '@/components/info-page';
export const metadata = {
  title: 'About Scholara',
  description:
    'A clearer path to scholarships for African and international students.',
  alternates: { canonical: '/about' },
  ...socialMetadata({
    title: 'About Scholara',
    description:
      'A clearer path to scholarships for African and international students.',
    url: '/about',
  }),
};
export default function About() {
  return (
    <InfoPage
      eyebrow="Our point of view"
      title="Big ambitions deserve clear information."
      intro="Scholara helps African and international students find opportunities, understand the real costs and apply at the official source."
    >
      <section>
        <h2>Less noise. More possibility.</h2>
        <p>
          Scholarship information should help you make a decision. We organize
          funding, eligibility, deadlines and documents into structured listings
          you can compare.
        </p>
      </section>
      <section>
        <h2>Clarity before commitment.</h2>
        <p>
          We separate what a scholarship covers from what you may need to pay.
          Missing amounts and requirements are marked “Not specified,” so you
          can confirm them with the provider.
        </p>
        <Link href="/how-we-verify">Read how we verify scholarships ↗</Link>
      </section>
      <section>
        <h2>Built for your next chapter.</h2>
        <p>
          Filter by nationality, destination, qualification and funding. Keep a
          local document checklist as you prepare, then go directly to the
          official application portal.
        </p>
        <Link className="button" href="/scholarships">
          Find your opportunity ↗
        </Link>
      </section>
    </InfoPage>
  );
}
