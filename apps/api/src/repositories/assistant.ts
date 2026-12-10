import { Prisma } from '@prisma/client';
import type { ScholarshipFilters } from '@scholara/shared';
import { prisma } from '../db';
import { buildSearchWhere, searchOrder } from './search';
export const assistantRepository = {
  faqs: () =>
    prisma.faq.findMany({
      where: { published: true },
      select: { question: true, answer: true },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      take: 100,
    }),
  async count(filters: ScholarshipFilters) {
    const rows = await prisma.$queryRaw<{ total: bigint }[]>(
      Prisma.sql`SELECT count(*) AS total FROM "Scholarship" s WHERE ${buildSearchWhere(filters)} AND s."isSample"=false`,
    );
    return Number(rows[0]?.total ?? 0);
  },
  async search(filters: ScholarshipFilters, slug?: string) {
    // Public predicates + explicit non-sample guard. Project only public evidence.
    const rows = await prisma.$queryRaw<
      {
        slug: string;
        title: string;
        providerName: string;
        hostCountry: string;
        englishRequirement: string;
        englishNotes: string | null;
        applicationDetails?: string;
        summary?: string;
        description?: string;
        degreeLevels?: string[];
        fieldsOfStudy?: string[];
        openToAfricanStudents?: boolean;
        linkVerifiedAt?: Date | null;
        linkCheckFailedAt?: Date | null;
        fundingType?: string;
        eligibleCountries?: string[];
        excludedCountries?: string[];
        eligibleRegions?: string[];
        eligibilityScope?: string;
        deadline?: Date | null;
        isRolling?: boolean;
        minGpa?: number | null;
        gpaScale?: number | null;
        maxAge?: number | null;
        minWorkExperienceYears?: number | null;
        requiredDocuments?: unknown;
        coveredItems: unknown;
        outOfPocketItems: unknown;
      }[]
    >(Prisma.sql`
      SELECT s."fieldsOfStudy",s."openToAfricanStudents",s."linkVerifiedAt",s."linkCheckFailedAt",s.summary,LEFT(s.description,2000) AS description,s."degreeLevels",s."fundingType",s."eligibleCountries",s."excludedCountries",s."eligibleRegions",s."eligibilityScope",s.deadline,s."isRolling",s."minGpa",s."gpaScale",s."maxAge",s."minWorkExperienceYears",s."requiredDocuments",s.slug,s.title,s."providerName",s."hostCountry",s."englishRequirement",s."englishNotes",s."coveredItems",s."outOfPocketItems",LEFT(COALESCE(to_jsonb(s)->>'applicationDetails', ''),3000) AS "applicationDetails"
      FROM "Scholarship" s WHERE ${buildSearchWhere(filters)} AND s."isSample"=false ${slug ? Prisma.sql`AND s.slug=${slug}` : Prisma.empty}
      ORDER BY ${searchOrder(filters)} LIMIT 3`);
    return rows;
  },
};
