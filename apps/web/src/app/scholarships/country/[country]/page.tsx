import { socialMetadata } from '@/lib/social-metadata';
import { LandingOverview } from '@/components/landing-overview';
import { SunriseHero } from '@/components/sunrise-hero';
import { notFound, permanentRedirect } from 'next/navigation';
import { findCountry } from '@scholara/shared';
import { getScholarships } from '@/lib/api';
import { apiQuery, rawSearchQuery } from '@/lib/search';
import { filterSchema } from '@scholara/shared';
import { SearchResults } from '@/components/search-results';
import { PublicHeader, PublicFooter } from '@/components/public-shell';
import type { SearchParams } from '@/lib/search';
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const c = findCountry((await params).country);
  if (!c) return { title: 'Country not found', robots: { index: false } };
  const path = '/scholarships/country/' + c.slug;
  return {
    title: `Scholarships in ${c.name}`,
    description: `Explore scholarships in ${c.name}. Compare funding, eligibility, English requirements and out-of-pocket costs.`,
    alternates: { canonical: path },
    ...socialMetadata({
      title: `Scholarships in ${c.name} | Scholara`,
      description: `Compare funding and eligibility for study in ${c.name}.`,
      url: path,
    }),
    robots: Object.values(await searchParams).some(Boolean)
      ? { index: false, follow: true }
      : undefined,
  };
}
export default async function Country({
  params,
  searchParams,
}: {
  params: Promise<{ country: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { country } = await params;
  const c = findCountry(country);
  if (!c) notFound();
  if (country !== c.slug) {
    const p = await searchParams;
    const q = rawSearchQuery(p);
    permanentRedirect(
      '/scholarships/country/' + c.slug + (q.size ? '?' + q : ''),
    );
  }
  if (
    (
      await getScholarships(
        '?' + apiQuery(filterSchema.parse({ hostCountry: [c.code] })),
      )
    ).total === 0
  )
    notFound();
  return (
    <>
      <PublicHeader />
      <main id="main-content">
        <SunriseHero
          title={`Scholarships in ${c.name}`}
          provider="Study destinations"
          breadcrumb={<a href="/scholarships">Scholarships</a>}
        />
        <div className="container">
          <p className="muted">
            Compare funding and application requirements for study in {c.name}.
            Nationality restrictions still apply—check each eligibility
            snapshot.
          </p>
          <LandingOverview
            heading={`Studying in ${c.name}: at a glance`}
            locked={{ hostCountry: [c.code] }}
          >
            <p>
              Visa rules, visa fees and proof-of-funds requirements for {c.name}{' '}
              depend on your nationality and can change. Check them with the
              country’s official immigration service, and check with the
              provider whether travel and health insurance are covered.
            </p>
          </LandingOverview>
          <SearchResults
            params={await searchParams}
            base={'/scholarships/country/' + c.slug}
            locked={{ hostCountry: [c.code] }}
          />
          <nav
            className="landing-links"
            aria-label="Related scholarship collections"
          >
            <a href="/scholarships/africa">
              Scholarships open to African students
            </a>
            <a href="/scholarships">All scholarships</a>
            <a href="/about">How we verify scholarships</a>
          </nav>
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
