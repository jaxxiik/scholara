import Link from 'next/link';
import {
  filterSchema,
  type FilterFacets,
  type ScholarshipFilters,
} from '@scholara/shared';
import { getScholarships, publicApi } from '@/lib/api';
import { landingFacts } from '@/lib/landing-facts';
import { apiQuery } from '@/lib/search';
export async function LandingOverview({
  heading,
  locked,
  children,
}: {
  heading: string;
  locked: Partial<ScholarshipFilters>;
  children: React.ReactNode;
}) {
  const query =
    '?' + apiQuery(filterSchema.parse({ ...locked, sort: 'deadline' }));
  const [page, facets] = await Promise.all([
    getScholarships(query).catch(() => null),
    publicApi<FilterFacets>('/meta/filters' + query).catch(() => undefined),
  ]);
  const next = page?.items.find((s) => s.deadline && !s.isRolling);
  return (
    <section className="card landing-overview">
      <h2>{heading}</h2>
      {page && <p>{landingFacts(page.total, facets).join(' ')}</p>}
      {next?.deadline && (
        <p>
          Next deadline:{' '}
          <Link prefetch={false} href={'/scholarships/' + next.slug}>
            {next.title}
          </Link>
          {next.isSample && ' (Preview)'}, closing{' '}
          <time dateTime={next.deadline.slice(0, 10)}>
            {new Date(next.deadline).toLocaleDateString('en-GB', {
              timeZone: 'UTC',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </time>
          .
        </p>
      )}
      {children}
    </section>
  );
}
