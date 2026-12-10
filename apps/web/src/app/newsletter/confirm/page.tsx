import { newsletterTokenSchema } from '@scholara/shared';
import { InfoPage } from '@/components/info-page';
import { NewsletterAction } from '@/components/newsletter-action';
export const metadata = {
  title: 'Confirm your scholarship emails',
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
      title="Confirm your scholarship emails"
      intro="Confirm that you requested scholarship post notifications. No student account is created."
    >
      {parsed.success ? (
        <NewsletterAction action="confirm" token={parsed.data.token} />
      ) : (
        <p className="notice" role="alert">
          This link is invalid. Please use the full link from your email.
        </p>
      )}
    </InfoPage>
  );
}
