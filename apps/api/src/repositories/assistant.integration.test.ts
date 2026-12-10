import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
vi.mock('../db', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const url =
    process.env.TEST_DATABASE_URL ?? 'postgresql://unused@localhost/unused';
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname))
    throw Error('Isolated local database required');
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});
import { prisma } from '../db';
import { assistantRepository as repo } from './assistant';
import { filterSchema, utcDay } from '@scholara/shared';
const prefix = 'assistantlocal' + Date.now();
describe.runIf(!!process.env.TEST_DATABASE_URL)(
  'assistant public evidence queries',
  () => {
    beforeAll(async () => {
      // Non-sample fixtures exist only in disposable localhost PostgreSQL to test the guard.
      for (const [index, status, isSample, days, english] of [
        [0, 'PUBLISHED', false, 5, 'WAIVED'],
        [1, 'PUBLISHED', true, 5, 'WAIVED'],
        [2, 'DRAFT', false, 5, 'WAIVED'],
        [3, 'PUBLISHED', false, -1, 'WAIVED'],
        [4, 'PUBLISHED', false, 5, 'REQUIRED'],
        [5, 'PUBLISHED', false, 5, 'ALTERNATIVE_ACCEPTED'],
      ] as const) {
        await prisma.scholarship.create({
          data: {
            slug: prefix + '-' + index,
            title: 'Synthetic isolated assistant award ' + index,
            providerName: 'Synthetic test provider',
            providerType: 'UNIVERSITY',
            hostCountry: 'DE',
            hostRegion: 'EUROPE',
            degreeLevels: ['MASTER'],
            fundingType: 'FULL',
            summary: 'Fictional isolated test fixture. Not a real scholarship.',
            description:
              'Fictional scholarship created only for a disposable database test.',
            eligibilityScope: 'WORLDWIDE',
            eligibleRegions: ['GLOBAL'],
            eligibleCountries: [],
            excludedCountries: [],
            fieldsOfStudy: [],
            englishRequirement: english,
            officialUrl: 'https://example.com/test-only',
            status,
            isSample,
            deadline: new Date(utcDay().getTime() + days * 86400000),
            dedupeKey: prefix + '-' + index,
            tags: [prefix],
            coveredItems: [],
            outOfPocketItems: [],
            requiredDocuments: [],
            postedByName: 'Private Staff Name',
          },
        });
      }
      await prisma.faq.createMany({
        data: [
          {
            id: prefix + '-faq1',
            question: prefix + ' public?',
            answer: 'Published answer',
            published: true,
          },
          {
            id: prefix + '-faq2',
            question: prefix + ' private?',
            answer: 'Private answer',
            published: false,
          },
        ],
      });
    });
    afterAll(async () => {
      await prisma.scholarship.deleteMany({
        where: { slug: { startsWith: prefix } },
      });
      await prisma.faq.deleteMany({ where: { id: { startsWith: prefix } } });
      await prisma.$disconnect();
    });
    it('combines public, non-sample, expiry and nationality/IELTS predicates without exposing authors', async () => {
      const result = await repo.search(
        filterSchema.parse({
          q: prefix,
          eligibilityScope: 'WORLDWIDE',
          eligibleCountry: 'NG',
          degreeLevel: 'MASTER',
          englishRequirement: 'WAIVED',
        }),
      );
      expect(result.map((r) => r.slug).sort()).toEqual([
        prefix + '-0',
        prefix + '-5',
      ]);
      expect(result[0]).not.toHaveProperty('postedByName');
      expect(result[0]).not.toHaveProperty('postedById');
      expect(result[0]).toHaveProperty('description');
      expect(await repo.count(filterSchema.parse({ q: prefix }))).toBe(3);
      expect(await repo.search(filterSchema.parse({}), prefix + '-2')).toEqual(
        [],
      );
      expect(await repo.search(filterSchema.parse({}), prefix + '-3')).toEqual(
        [],
      );
      expect(await repo.search(filterSchema.parse({}), prefix + '-1')).toEqual(
        [],
      );
    });
    it('selects only published FAQ text, without staff or inquiry context', async () => {
      const faqs = (await repo.faqs()).filter((f) =>
        f.question.startsWith(prefix),
      );
      expect(faqs).toEqual([
        { question: prefix + ' public?', answer: 'Published answer' },
      ]);
    });
  },
);
