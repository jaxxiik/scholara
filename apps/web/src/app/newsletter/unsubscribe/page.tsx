import { newsletterTokenSchema } from '@scholara/shared';
import { InfoPage } from '@/components/info-page';
import { NewsletterAction } from '@/components/newsletter-action';
export const metadata = {
  title: 'Unsubscribe from scholarship emails',
  robots: { index: false, follow: false },
  referrer: 'no-referrer' as const,
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { token } = await searchParams;
  const parsed = newsletterTokenSchema.safeParse({ token });
  return (
    <InfoPage
      eyebrow="Scholarship emails"
      title="Unsubscribe from scholarship emails"
      intro="Use the button below to stop scholarship post emails. You can subscribe again at any time."
    >
      {parsed.success ? (
        <NewsletterAction action="unsubscribe" token={parsed.data.token} />
      ) : (
        <p className="notice" role="alert">
          This link is invalid. Please use the full link from your email.
        </p>
      )}
    </InfoPage>
  );
}
