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
  async search(filters: ScholarshipFilters) {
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
        coveredItems: unknown;
        outOfPocketItems: unknown;
      }[]
    >(Prisma.sql`
      SELECT s.slug,s.title,s."providerName",s."hostCountry",s."englishRequirement",s."englishNotes",s."coveredItems",s."outOfPocketItems",COALESCE(to_jsonb(s)->>'applicationDetails', '') AS "applicationDetails"
      FROM "Scholarship" s WHERE ${buildSearchWhere(filters)} AND s."isSample"=false
      ORDER BY ${searchOrder(filters)} LIMIT 3`);
    return rows;
  },
};
