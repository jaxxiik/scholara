import Link from 'next/link';
import { InfoPage } from '@/components/info-page';
export const metadata = {
  title: 'Frequently asked questions',
  description:
    'Answers about scholarship filters, verification, costs and privacy.',
  alternates: { canonical: '/faq' },
  openGraph: { title: 'Scholara FAQs', url: '/faq' },
  twitter: { card: 'summary', title: 'Scholara FAQs' },
};
const faqs = [
  [
    'Does Scholara award scholarships?',
    'No. We organize information and link to official providers. Applications and award decisions are handled by those providers.',
  ],
  [
    'What does Open Worldwide mean?',
    'The listing states that all nationalities may apply. Other requirements, such as qualifications or language proficiency, can still apply. Listings with recorded country exclusions do not receive this badge.',
  ],
  [
    'What does a verified link mean?',
    'The official URL passed an availability check at the timestamp shown. Always confirm current terms at the provider’s portal.',
  ],
  [
    'Does “fully funded” mean I will pay nothing?',
    'Not necessarily. Compare the covered and out-of-pocket lists, and confirm unknown costs such as visas, travel and insurance.',
  ],
  [
    'Where is my document checklist saved?',
    'In localStorage in this browser. It does not sync to an account. Clearing browser data removes it.',
  ],
  [
    'Why am I seeing Preview Mode?',
    'Some listings are fictional examples that demonstrate the product. They are marked Preview and have no application button.',
  ],
  [
    'Can I use Scholara without optional analytics?',
    'Yes. Choose Essential Only in the consent card, or reopen Cookie Preferences in the footer at any time.',
  ],
];
export default function FAQ() {
  return (
    <InfoPage
      eyebrow="A few useful answers"
      title="Good questions. Clear answers."
      intro="Start here, then check the official source for the requirements of a particular scholarship."
    >
      <section className="faq-list">
        {faqs.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <Link href="/contact">Still have a question? Contact us ↗</Link>
    </InfoPage>
  );
}
