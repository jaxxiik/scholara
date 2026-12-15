import { Prisma } from '@prisma/client';
import { config } from '../config';
import {
  countryRegionMap,
  deadlineRange,
  utcDay,
  type ScholarshipFilters,
} from '@scholara/shared';
export const searchDocument = Prisma.sql`public.scholarship_search_document(s."title",s."providerName",s."summary",s."tags",s."fieldsOfStudy")`;
export function buildSearchWhere(
  f: ScholarshipFilters,
  admin = false,
  now = new Date(),
): Prisma.Sql {
  const clauses: Prisma.Sql[] = [];
  if (!admin) {
    if (config.NODE_ENV === 'production')
      clauses.push(Prisma.sql`s."isSample"=false`);
    clauses.push(Prisma.sql`s."status"='PUBLISHED'::"ScholarshipStatus"`);
    clauses.push(
      Prisma.sql`(s."isRolling" OR s."deadline" IS NULL OR s."deadline">=${utcDay(now)})`,
    );
  } else if (f.status)
    clauses.push(Prisma.sql`s."status"=${f.status}::"ScholarshipStatus"`);
  if (f.eligibilityScope === 'WORLDWIDE')
    clauses.push(
      Prisma.sql`(s."eligibleRegions" @> ARRAY['GLOBAL']::"Region"[] AND cardinality(s."excludedCountries")=0)`,
    );
  else if (f.eligibilityScope)
    clauses.push(
      Prisma.sql`s."eligibilityScope"=${f.eligibilityScope}::"EligibilityScope"`,
    );
  if (f.hostCountry.length)
    clauses.push(
      Prisma.sql`s."hostCountry" IN (${Prisma.join(f.hostCountry)})`,
    );
  if (f.degreeLevel.length)
    clauses.push(
      Prisma.sql`s."degreeLevels" && ARRAY[${Prisma.join(f.degreeLevel)}]::"DegreeLevel"[]`,
    );
  if (f.fundingType.length)
    clauses.push(
      Prisma.sql`s."fundingType"::text IN (${Prisma.join(f.fundingType)})`,
    );
  if (f.englishRequirement) {
    const values = ['WAIVED', 'NOT_REQUIRED'].includes(f.englishRequirement)
      ? ['WAIVED', 'ALTERNATIVE_ACCEPTED']
      : [f.englishRequirement];
    clauses.push(
      Prisma.sql`s."englishRequirement"::text IN (${Prisma.join(values)})`,
    );
  }
  if (f.openToAfricanStudents !== undefined)
    clauses.push(
      f.openToAfricanStudents
        ? Prisma.sql`(s."openToAfricanStudents" OR s."eligibleRegions" @> ARRAY['GLOBAL']::"Region"[] OR s."eligibleRegions" @> ARRAY['AFRICA']::"Region"[])`
        : Prisma.sql`(s."openToAfricanStudents"=${f.openToAfricanStudents} AND NOT s."eligibleRegions" && ARRAY['GLOBAL','AFRICA']::"Region"[])`,
    );
  const region = f.eligibleRegion ?? f.region;
  const country = f.eligibleCountry ?? f.nationality;
  if (region) {
    const memberCountries = [...countryRegionMap]
      .filter(([, r]) => r === region)
      .map(([code]) => code);
    clauses.push(
      Prisma.sql`(s."eligibleRegions" @> ARRAY[${region}]::"Region"[] OR s."eligibleRegions" @> ARRAY['GLOBAL']::"Region"[] OR (${region}='AFRICA' AND s."openToAfricanStudents") ${memberCountries.length ? Prisma.sql`OR s."eligibleCountries" && ARRAY[${Prisma.join(memberCountries)}]::text[]` : Prisma.empty})`,
    );
  }
  if (country) {
    const region = countryRegionMap.get(country);
    clauses.push(
      Prisma.sql`NOT (s."excludedCountries" @> ARRAY[${country}]::text[]) AND (s."eligibleCountries" @> ARRAY[${country}]::text[] OR s."eligibleRegions" @> ARRAY['GLOBAL']::"Region"[] ${region ? Prisma.sql`OR s."eligibleRegions" @> ARRAY[${region}]::"Region"[]` : Prisma.empty} ${region === 'AFRICA' ? Prisma.sql`OR (s."eligibilityScope"='UNSPECIFIED'::"EligibilityScope" AND s."openToAfricanStudents")` : Prisma.empty})`,
    );
  }
  if (f.deadlineWindow === 'rolling')
    clauses.push(Prisma.sql`s."isRolling"=true`);
  else if (
    f.deadlineWindow === 'closingSoon' ||
    f.deadlineWindow === 'next3Months'
  ) {
    const { from, through } = deadlineRange(f.deadlineWindow, now);
    clauses.push(
      Prisma.sql`(NOT s."isRolling" AND s."deadline">=${from} AND s."deadline"<=${through})`,
    );
  }
  if (f.q)
    clauses.push(
      Prisma.sql`${searchDocument} @@ websearch_to_tsquery('english',${f.q})`,
    );
  return clauses.length
    ? Prisma.sql`(${Prisma.join(clauses, ' AND ')})`
    : Prisma.sql`true`;
}
export function searchOrder(f: ScholarshipFilters): Prisma.Sql {
  if (f.sort === 'relevance' && f.q)
    return Prisma.sql`ts_rank_cd(${searchDocument},websearch_to_tsquery('english',${f.q})) DESC,s."publishedAt" DESC NULLS LAST,s."id" ASC`;
  if (f.sort === 'deadline')
    return Prisma.sql`s."deadline" ASC NULLS LAST,s."id" ASC`;
  return Prisma.sql`s."publishedAt" DESC NULLS LAST,s."createdAt" DESC,s."id" ASC`;
}
