import Link from 'next/link';
import { CampusAnimation } from '@/components/campus-animation';
import { CoverageShowcase } from '@/components/coverage-showcase';
import { PublicHeader, PublicFooter } from '@/components/public-shell';
import { SearchResults } from '@/components/search-results';
import { parseSearch, removeFilter, type SearchParams } from '@/lib/search';
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const p = await searchParams;
  return {
    alternates: { canonical: '/' },
    twitter: {
      card: 'summary' as const,
      title: 'Scholara — Funding your next chapter',
      description:
        'Scholarships with clear eligibility, official links and honest costs.',
    },
    openGraph: {
      title: 'Scholara — Funding your next chapter',
      description:
        'Find scholarships with clear eligibility, real costs and direct official links.',
      url: '/',
    },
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
      <PublicHeader />
      <CampusAnimation />
      <main id="main-content" className="container">
        <section className="hero">
          <div>
            <p className="eyebrow">Opportunity, without the guesswork</p>
            <h1>
              Big ambitions.
              <br />
              <em>Clear opportunities.</em>
            </h1>
            <p className="muted">
              Find funding for your next chapter. Understand the requirements,
              see the real costs, and go straight to the source.
            </p>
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
                  Find my opportunity <span aria-hidden="true">↗</span>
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
            <nav
              className="quick-filters"
              aria-label="Quick scholarship filters"
            >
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
                  <span aria-hidden="true">{pill.active ? '✓' : '↗'}</span>
                </Link>
              ))}
            </nav>
            <p className="hero-footnote">
              <span aria-hidden="true">✓</span> Direct official links. No
              clickbait. No guesswork.
            </p>
          </div>
          <CoverageShowcase />
        </section>
        <SearchResults
          params={params}
          base="/"
          locked={{ limit: 8 }}
          heroSearch
        />
      </main>
      <PublicFooter />
    </>
  );
}
