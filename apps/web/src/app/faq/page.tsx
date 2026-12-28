import { socialMetadata } from '@/lib/social-metadata';
import { publicApi } from '@/lib/api';
import type { FaqEntry } from '@scholara/shared';
import Link from 'next/link';
import { InfoPage } from '@/components/info-page';
export const metadata = {
  title: 'Frequently asked questions',
  description:
    'Answers about scholarship filters, verification, costs and privacy.',
  alternates: { canonical: '/faq' },
  ...socialMetadata({
    title: 'Scholara FAQs',
    description:
      'Answers about scholarship filters, verification, costs and privacy.',
    url: '/faq',
  }),
};
export default async function FAQ() {
  const faqs = await publicApi<FaqEntry[]>('/faqs').catch(() => []);
  return (
    <InfoPage
      eyebrow="A few useful answers"
      title="Good questions. Clear answers."
      intro="Start here, then check the official source for the requirements of a particular scholarship."
    >
      <section className="faq-list">
        {!faqs.length && (
          <p>
            Answers are being updated. Please contact us with your question.
          </p>
        )}
        {faqs.map(({ id, question: q, answer: a }) => (
          <details key={id}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <Link href="/contact">Still have a question? Contact us ↗</Link>
    </InfoPage>
  );
}
