import { socialMetadata } from '@/lib/social-metadata';
import { BrowseCollections } from '@/components/collection-links';
import { SunriseHero } from '@/components/sunrise-hero';
import { GraduationCap } from '@/components/graduation-cap';
import { PublicHeader, PublicFooter } from '@/components/public-shell';
import { SearchResults } from '@/components/search-results';
import type { SearchParams } from '@/lib/search';
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const p = await searchParams;
  return {
    title: 'Find scholarships',
    description:
      'Filter scholarships by host country, degree, funding, English proof and deadline.',
    alternates: { canonical: '/scholarships' },
    ...socialMetadata({
      title: 'Find scholarships | Scholara',
      description:
        'Filter scholarships by eligibility, country, funding and deadlines.',
      url: '/scholarships',
    }),
    robots: Object.values(p).some(Boolean)
      ? { index: false, follow: true }
      : undefined,
  };
}
export default async function Scholarships({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <>
      <PublicHeader />
      <main id="main-content">
        <SunriseHero
          title="Find the funding that fits."
          provider="Your next chapter"
          breadcrumb={<a href="/">Home</a>}
        >
          <GraduationCap />
        </SunriseHero>
        <div className="container">
          <p className="muted">
            Combine your preferences. Compare the real costs. Apply at the
            official source.
          </p>
          <SearchResults params={await searchParams} />
          <BrowseCollections />
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
