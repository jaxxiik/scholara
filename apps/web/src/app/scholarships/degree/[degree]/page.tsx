import { socialMetadata } from '@/lib/social-metadata';
import { LandingOverview } from '@/components/landing-overview';
import { SunriseHero } from '@/components/sunrise-hero';
import { notFound, permanentRedirect } from 'next/navigation';
import { degreeOptions } from '@scholara/shared';
import { getScholarships } from '@/lib/api';
import { apiQuery, rawSearchQuery } from '@/lib/search';
import { filterSchema } from '@scholara/shared';
import { SearchResults } from '@/components/search-results';
import { PublicHeader, PublicFooter } from '@/components/public-shell';
import type { SearchParams } from '@/lib/search';
const degreeAdvice: Record<(typeof degreeOptions)[number]['value'], string> = {
  BACHELOR:
    'Check which secondary-school certificates and grades the provider accepts, and whether funding covers every year of the degree or must be renewed.',
  MASTER:
    'Check whether you need a separate university admission before applying for funding, and whether the award covers the full length of the programme.',
  PHD: 'Check whether you need a supervisor or research proposal before applying, and how many years of tuition and living costs are funded.',
  FELLOWSHIP:
    'Check the expected career stage, whether you must be affiliated with an institution, and what the stipend is meant to cover.',
  POSTDOC:
    'Check how recently your PhD must have been awarded, whether a host institution must support you, and whether research costs are included.',
  INTERNSHIP:
    'Check whether you must be enrolled as a student, whether the placement is paid, and who arranges housing and work permission.',
};
function findDegree(value: string) {
  return degreeOptions.find(
    (d) => d.slug === value || d.value.toLowerCase() === value.toLowerCase(),
  );
}
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ degree: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const d = findDegree((await params).degree);
  if (!d) return { title: 'Degree not found', robots: { index: false } };
  const path = '/scholarships/degree/' + d.slug;
  return {
    title: `${d.label} scholarships`,
    description: `Find ${d.label} funding with clear eligibility, application deadlines and transparent costs.`,
    alternates: { canonical: path },
    ...socialMetadata({
      title: `${d.label} scholarships | Scholara`,
      description: `Compare ${d.label} funding, requirements and costs.`,
      url: path,
    }),
    robots: Object.values(await searchParams).some(Boolean)
      ? { index: false, follow: true }
      : undefined,
  };
}
export default async function Degree({
  params,
  searchParams,
}: {
  params: Promise<{ degree: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { degree } = await params;
  const d = findDegree(degree);
  if (!d) notFound();
  if (degree !== d.slug) {
    const q = rawSearchQuery(await searchParams);
    permanentRedirect(
      '/scholarships/degree/' + d.slug + (q.size ? '?' + q : ''),
    );
  }
  if (
    (
      await getScholarships(
        '?' + apiQuery(filterSchema.parse({ degreeLevel: [d.value] })),
      )
    ).total === 0
  )
    notFound();
  return (
    <>
      <PublicHeader />
      <main id="main-content">
        <SunriseHero
          title={`${d.label} scholarships`}
          provider="Your academic path"
          breadcrumb={<a href="/scholarships">Scholarships</a>}
        />
        <div className="container">
          <p className="muted">
            Explore funding for your next stage of learning. Filter by
            destination, costs and requirements.
          </p>
          <LandingOverview
            heading={`${d.label} funding: at a glance`}
            locked={{ degreeLevel: [d.value] }}
          >
            <p>{degreeAdvice[d.value]}</p>
          </LandingOverview>
          <SearchResults
            params={await searchParams}
            base={'/scholarships/degree/' + d.slug}
            locked={{ degreeLevel: [d.value] }}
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
