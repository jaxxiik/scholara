import { socialMetadata } from '@/lib/social-metadata';
import { ContactForm } from '@/components/contact-form';
import { InfoPage } from '@/components/info-page';
export const metadata = {
  title: 'Contact Scholara',
  description:
    'Contact the Scholara team with scholarship questions or corrections.',
  alternates: { canonical: '/contact' },
  ...socialMetadata({
    title: 'Contact Scholara',
    description:
      'Contact the Scholara team with scholarship questions or corrections.',
    url: '/contact',
  }),
};
export default function Contact() {
  return (
    <InfoPage
      eyebrow="Let’s talk"
      title="A little guidance goes a long way."
      intro="Have a question, spotted a broken link or want to suggest a correction? Get in touch with the Scholara team."
    >
      <section className="contact-card">
        <h2>Talk to us on WhatsApp</h2>
        <p>
          For a listing correction, include its Scholara URL and a link to the
          official source. Please avoid sending passwords, identity documents or
          financial information.
        </p>
        <a
          className="button"
          href="https://wa.me/905078145939"
          target="_blank"
          rel="noopener noreferrer"
        >
          +90 507 814 5939 ↗
        </a>
      </section>
      <section>
        <ContactForm />
      </section>
      <section>
        <h2>Preparing an application?</h2>
        <p>
          The scholarship provider makes admission and funding decisions. Use
          the official application portal for binding eligibility requirements,
          deadlines and application support.
        </p>
      </section>
    </InfoPage>
  );
}
