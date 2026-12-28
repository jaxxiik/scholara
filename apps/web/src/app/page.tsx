import { socialMetadata } from '@/lib/social-metadata';
import { BrowseCollections } from '@/components/collection-links';
import {
  serializeStructuredData,
  siteStructuredData,
} from '@/lib/structured-data';
import Link from 'next/link';
import { GraduationCap } from '@/components/graduation-cap';
import { SunriseHero } from '@/components/sunrise-hero';
import { PublicHeader, PublicFooter } from '@/components/public-shell';
import { SearchResults } from '@/components/search-results';
import { parseSearch, removeFilter, type SearchParams } from '@/lib/search';
const homeTitle =
  'Scholarships for African & International Students | Scholara';
const homeDescription =
  'Find scholarships open to African and international students, with clear eligibility, real costs, deadlines and direct official links.';
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const p = await searchParams;
  return {
    alternates: { canonical: '/' },
    title: { absolute: homeTitle },
    description: homeDescription,
    ...socialMetadata({
      title: homeTitle,
      description: homeDescription,
      url: '/',
    }),
    robots: Object.values(p).some(Boolean)
      ? { index: false, follow: true }
      : undefined,
  };
}
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { filters, query } = parseSearch(params, { limit: 8 });
  const african = removeFilter(query, 'openToAfricanStudents');
  if (!filters.openToAfricanStudents)
    african.set('openToAfricanStudents', 'true');
  return (
    <>
      <PublicHeader sunrise />
      <main id="main-content">
        <SunriseHero
          home
          title="Find scholarships you can trust."
          provider="Clear eligibility. Real costs. Direct official links."
        >
          <GraduationCap />
          <form
            key={query.toString()}
            action="/#opportunities"
            className="hero-search"
          >
            <label htmlFor="hero-search">Find a scholarship</label>
            <div>
              <input
                id="hero-search"
                type="search"
                name="q"
                defaultValue={filters.q ?? ''}
                placeholder="University, subject or scholarship"
                maxLength={200}
              />
              <button aria-label="Search scholarships">
                Search <span aria-hidden="true">↗</span>
              </button>
            </div>
            {[...query]
              .filter(([key]) => !['q', 'page'].includes(key))
              .map(([key, value], index) => (
                <input
                  key={key + index}
                  type="hidden"
                  name={key}
                  value={value}
                />
              ))}
          </form>
          <nav className="quick-filters" aria-label="Quick scholarship filters">
            {[
              {
                label: 'Open to African students',
                href: '/?' + african,
                active: filters.openToAfricanStudents,
              },
              {
                label: 'Open Worldwide',
                href:
                  '/?' +
                  (() => {
                    const p = removeFilter(query, 'eligibilityScope');
                    if (filters.eligibilityScope !== 'WORLDWIDE')
                      p.set('eligibilityScope', 'WORLDWIDE');
                    return p;
                  })(),
                active: filters.eligibilityScope === 'WORLDWIDE',
              },
              {
                label: 'Fully Funded',
                href:
                  '/?' +
                  (() => {
                    const p = removeFilter(query, 'fundingType');
                    if (!filters.fundingType.includes('FULL'))
                      p.set('fundingType', 'fully-funded');
                    return p;
                  })(),
                active: filters.fundingType.includes('FULL'),
              },
              {
                label: 'No IELTS',
                href:
                  '/?' +
                  (() => {
                    const p = removeFilter(query, 'englishRequirement');
                    if (filters.englishRequirement !== 'WAIVED')
                      p.set('englishRequirement', 'waived');
                    return p;
                  })(),
                active: filters.englishRequirement === 'WAIVED',
              },
            ].map((pill) => (
              <Link
                key={pill.label}
                prefetch={false}
                aria-current={pill.active ? 'true' : undefined}
                className={pill.active ? 'is-active' : ''}
                href={pill.href + '#opportunities'}
              >
                {pill.label}
                <span aria-hidden="true">
                  {pill.active || pill.label === 'Open to African students'
                    ? '✓'
                    : '↗'}
                </span>
              </Link>
            ))}
          </nav>
        </SunriseHero>
        <div className="container">
          <SearchResults
            params={params}
            base="/"
            locked={{ limit: 8 }}
            heroSearch
          />
          <BrowseCollections />
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeStructuredData(
              siteStructuredData(
                process.env.WEB_URL ?? 'http://localhost:3000',
              ),
            ),
          }}
        />
      </main>
      <PublicFooter />
    </>
  );
}
