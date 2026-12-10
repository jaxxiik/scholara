import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  countries,
  countryName,
  degreeOptions,
  countrySlug,
  type ScholarshipFilters,
  type FilterFacets,
} from '@scholara/shared';
import { getScholarships, publicApi } from '@/lib/api';
import {
  parseSearch,
  apiQuery,
  searchQuery,
  removeFilter,
  fundingOptions,
  englishOptions,
  type SearchParams,
} from '@/lib/search';
import { PreviewNotice } from './preview-notice';
import { ScholarshipCard } from './scholarship-card';
export async function SearchResults({
  params,
  base = '/scholarships',
  locked = {},
  requireResults = false,
  heroSearch = false,
}: {
  params: SearchParams;
  base?: string;
  locked?: Partial<ScholarshipFilters>;
  requireResults?: boolean;
  heroSearch?: boolean;
}) {
  const { filters: f, query, error } = parseSearch(params, locked);
  let data;
  let facets: FilterFacets | undefined;
  let unavailable = false;
  try {
    [data, facets] = await Promise.all([
      getScholarships('?' + apiQuery(f)),
      publicApi<FilterFacets>('/meta/filters?' + apiQuery(f)).catch(
        () => undefined,
      ),
    ]);
  } catch {
    unavailable = true;
  }
  if (requireResults && data?.total === 0 && !error) notFound();
  const toggle = removeFilter(query, 'openToAfricanStudents');
  if (!f.openToAfricanStudents) toggle.set('openToAfricanStudents', 'true');
  const lockedKeys = new Set(Object.keys(locked));
  const chips: [string, string, string][] = [];
  for (const [key, value] of query) {
    if (['page', 'limit', 'sort'].includes(key) || lockedKeys.has(key))
      continue;
    let label = value;
    if (key === 'hostCountry' || key === 'eligibleCountry')
      label = countryName(
        key === 'eligibleCountry'
          ? f.eligibleCountry!
          : f.hostCountry.find((c) => countrySlug(c) === value)!,
      );
    else if (key === 'degreeLevel')
      label = degreeOptions.find((d) => d.slug === value)?.label ?? value;
    else if (key === 'fundingType')
      label = fundingOptions.find((d) => d.slug === value)?.label ?? value;
    else if (key === 'englishRequirement')
      label = englishOptions.find((d) => d.slug === value)?.label ?? value;
    else if (key === 'openToAfricanStudents')
      label = f.openToAfricanStudents
        ? 'Open to African students'
        : 'African eligibility: no';
    else if (key === 'eligibilityScope')
      label =
        value === 'WORLDWIDE'
          ? 'Open Worldwide'
          : value === 'CONTINENTS'
            ? 'Continents'
            : 'Specific countries';
    else if (key === 'eligibleRegion') label = value.replaceAll('_', ' ');
    else if (key === 'deadlineWindow')
      label =
        {
          closingSoon: 'Closing in 30 days',
          next3Months: 'Next 3 months',
          rolling: 'Rolling',
          open: 'Open',
        }[value] ?? value;
    chips.push([key, value, label]);
  }
  function select(
    name: string,
    label: string,
    options: readonly { slug: string; label: string }[],
    current?: string,
  ) {
    return (
      <div className="filter-field">
        <label htmlFor={'search-' + name}>{label}</label>
        <select
          id={'search-' + name}
          name={name}
          defaultValue={current ?? ''}
          data-auto-sort={name === 'sort' ? 'true' : undefined}
        >
          <option value="">All options</option>
          {options.map((o) => (
            <option key={o.slug} value={o.slug}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    );
  }
  function checks(
    name: 'hostCountry' | 'degreeLevel' | 'fundingType',
    label: string,
    options: readonly { value: string; slug: string; label: string }[],
    values: string[],
  ) {
    return (
      <fieldset className="filter-choices">
        <legend>{label}</legend>
        {options.map((o) => (
          <label key={o.value}>
            <input
              type="checkbox"
              name={name}
              value={o.slug}
              defaultChecked={values.includes(o.value)}
              disabled={lockedKeys.has(name)}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </fieldset>
    );
  }
  const popularCountries = countries.filter(
    (c) =>
      f.hostCountry.includes(c.code) ||
      facets?.hostCountries.some((row) => row.hostCountry === c.code),
  );
  const countryChoices = (
    popularCountries.length ? popularCountries : countries
  ).map((c) => ({
    value: c.code,
    slug: c.slug,
    label:
      c.name +
      (facets
        ? ' (' +
          (facets.hostCountries.find((row) => row.hostCountry === c.code)
            ?._count ?? 0) +
          ')'
        : ''),
  }));
  return (
    <section
      id="opportunities"
      className="discovery"
      aria-label="Scholarship directory"
    >
      {data?.items.some((s) => s.isSample) && <PreviewNotice />}
      <form key={query.toString()} action={base} className="discovery-form">
        {!heroSearch ? (
          <div className="search-bar">
            <label htmlFor="scholarship-search">Search scholarships</label>
            <div>
              <input
                type="search"
                id="scholarship-search"
                name="q"
                defaultValue={f.q ?? ''}
                placeholder="Subject, university, scholarship or field"
                maxLength={200}
              />
              <button>Search ↗</button>
            </div>
          </div>
        ) : (
          <input type="hidden" name="q" value={f.q ?? ''} />
        )}
        <div className="search-layout">
          <details open className="filter-drawer">
            <summary>
              Filter scholarships {chips.length > 0 && `(${chips.length})`}
            </summary>
            <div className="filter-panel">
              <h2>Find your fit</h2>
              {select(
                'eligibilityScope',
                'Eligibility scope',
                [
                  { slug: 'WORLDWIDE', label: 'Open Worldwide' },
                  { slug: 'CONTINENTS', label: 'Entire continents' },
                  { slug: 'COUNTRIES', label: 'Specific countries' },
                ],
                f.eligibilityScope,
              )}
              {select(
                'eligibleCountry',
                'Your nationality',
                countries.map((c) => ({ slug: c.slug, label: c.name })),
                f.eligibleCountry ? countrySlug(f.eligibleCountry) : undefined,
              )}
              {select(
                'eligibleRegion',
                'Eligible region',
                [
                  'AFRICA',
                  'EUROPE',
                  'ASIA',
                  'NORTH_AMERICA',
                  'SOUTH_AMERICA',
                  'OCEANIA',
                  'GLOBAL',
                ].map((v) => ({ slug: v, label: v.replaceAll('_', ' ') })),
                f.eligibleRegion,
              )}
              {checks(
                'degreeLevel',
                'Degree level',
                degreeOptions,
                f.degreeLevel,
              )}
              <details className="country-filter">
                <summary>
                  Host country{' '}
                  {f.hostCountry.length
                    ? `(${f.hostCountry.length} selected)`
                    : ''}
                </summary>
                {checks(
                  'hostCountry',
                  'Study destinations',
                  countryChoices,
                  f.hostCountry,
                )}
                {popularCountries.length > 0 && (
                  <details>
                    <summary>More destinations</summary>
                    {checks(
                      'hostCountry',
                      'Other countries',
                      countries
                        .filter(
                          (c) =>
                            !popularCountries.some((p) => p.code === c.code),
                        )
                        .map((c) => ({
                          value: c.code,
                          slug: c.slug,
                          label: c.name,
                        })),
                      f.hostCountry,
                    )}
                  </details>
                )}
              </details>
              {checks(
                'fundingType',
                'Funding type',
                fundingOptions,
                f.fundingType,
              )}
              {select(
                'englishRequirement',
                'IELTS / TOEFL',
                englishOptions,
                englishOptions.find((v) => v.value === f.englishRequirement)
                  ?.slug,
              )}
              {select(
                'deadlineWindow',
                'Deadline',
                [
                  { slug: 'open', label: 'Open applications' },
                  { slug: 'closingSoon', label: 'Closing soon (30 days)' },
                  { slug: 'next3Months', label: 'Next 3 months' },
                  { slug: 'rolling', label: 'Rolling applications' },
                ],
                f.deadlineWindow,
              )}
              <label className="toggle-field">
                <span>
                  <input
                    type="checkbox"
                    name="openToAfricanStudents"
                    value="true"
                    defaultChecked={f.openToAfricanStudents === true}
                    disabled={lockedKeys.has('openToAfricanStudents')}
                  />{' '}
                  Open to African students
                </span>
              </label>
              <button>Apply filters</button>
              <Link href={base}>Clear all</Link>
            </div>
          </details>
          <div className="results-panel">
            {error && (
              <p className="notice" role="alert">
                {error}
              </p>
            )}
            <div className="row results-heading">
              <div>
                <p className="eyebrow">The opportunity directory</p>
                <h2>
                  {data ? `${data.total} scholarships` : 'Explore scholarships'}
                </h2>
                {f.q && <p className="result-query">Results for “{f.q}”</p>}
              </div>
              {select(
                'sort',
                'Sort by',
                [
                  { slug: 'relevance', label: 'Most relevant' },
                  { slug: 'newest', label: 'Newest first' },
                  { slug: 'deadline', label: 'Deadline first' },
                ],
                f.sort,
              )}
            </div>
            {chips.length > 0 && (
              <nav className="active-filters" aria-label="Active filters">
                {chips.map(([key, value, label]) => (
                  <Link
                    key={key + value}
                    href={
                      base +
                      '?' +
                      removeFilter(query, key, value) +
                      '#opportunities'
                    }
                    aria-label={'Remove ' + label + ' filter'}
                  >
                    {label} ×
                  </Link>
                ))}
                <Link href={base}>Clear all</Link>
              </nav>
            )}
            {unavailable ? (
              <p role="status" className="notice">
                Scholarship listings are temporarily unavailable. Please try
                again shortly.
              </p>
            ) : data?.items.length ? (
              <div className="grid results-grid">
                {data.items.map((s) => (
                  <ScholarshipCard key={s.id} item={s} />
                ))}
              </div>
            ) : (
              <div className="card">
                <h3>No matching scholarships</h3>
                <p>
                  Try removing a country, degree or funding filter. English
                  alternatives and rolling deadlines can broaden your options.
                </p>
                <Link href={base}>Clear filters</Link>
              </div>
            )}
            {data && (
              <nav aria-label="Results pages" className="row">
                {f.page > 1 && (
                  <Link
                    className="button secondary"
                    href={
                      base +
                      '?' +
                      searchQuery({ ...f, page: f.page - 1 }) +
                      '#opportunities'
                    }
                  >
                    ← Previous page
                  </Link>
                )}
                {[
                  ...new Set([
                    1,
                    Math.ceil(data.total / data.limit),
                    ...Array.from({ length: 5 }, (_, i) => f.page - 2 + i),
                  ]),
                ]
                  .filter(
                    (page) =>
                      page >= 1 && page <= Math.ceil(data.total / data.limit),
                  )
                  .sort((a, b) => a - b)
                  .map((page, index, pages) => (
                    <span key={page} className="row">
                      {index > 0 && page - pages[index - 1] > 1 && (
                        <span aria-hidden="true">…</span>
                      )}
                      <Link
                        className={
                          page === f.page ? 'button' : 'button secondary'
                        }
                        aria-label={'Page ' + page}
                        aria-current={page === f.page ? 'page' : undefined}
                        href={
                          base +
                          '?' +
                          searchQuery({ ...f, page }) +
                          '#opportunities'
                        }
                      >
                        {page}
                      </Link>
                    </span>
                  ))}
                {data.total > data.page * data.limit && (
                  <Link
                    className="button"
                    href={
                      base +
                      '?' +
                      searchQuery({ ...f, page: f.page + 1 }) +
                      '#opportunities'
                    }
                  >
                    See more →
                  </Link>
                )}
              </nav>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
