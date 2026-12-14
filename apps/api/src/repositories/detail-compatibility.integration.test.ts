import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import request from 'supertest';
vi.mock('../db', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const url =
    process.env.LEGACY_DETAILS_DATABASE_URL ??
    'postgresql://unused@localhost/unused';
  const parsed = new URL(url);
  if (
    !['localhost', '127.0.0.1'].includes(parsed.hostname) ||
    (process.env.LEGACY_DETAILS_DATABASE_URL &&
      !parsed.pathname.endsWith('/scholara_legacy_details'))
  )
    throw Error(
      'Use the dedicated disposable scholara_legacy_details database',
    );
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});
import { prisma } from '../db';
import { createApp } from '../app';
import { scholarshipRepository as repo } from './scholarships';
import { assistantRepository } from './assistant';
import { recommendationRepository } from './recommendations';
import { signAdmin } from '../services/auth';
import { scholarshipInputSchema, filterSchema } from '@scholara/shared';
const prefix = 'sample-detail-compat-' + Date.now(),
  app = createApp();
let id = '';
describe.runIf(!!process.env.LEGACY_DETAILS_DATABASE_URL)(
  'public details during additive schema rollout',
  () => {
    beforeAll(async () => {
      for (const [suffix, country, degree, status, sample, expired] of [
        ['main', 'DE', 'MASTER', 'PUBLISHED', true, false],
        ['same-country', 'DE', 'BACHELOR', 'PUBLISHED', true, false],
        ['same-degree', 'CA', 'MASTER', 'PUBLISHED', true, false],
        ['unrelated', 'CA', 'PHD', 'PUBLISHED', true, false],
        ['draft', 'DE', 'MASTER', 'DRAFT', true, false],
        ['expired', 'DE', 'MASTER', 'PUBLISHED', true, true],
        ['other-sample-status', 'DE', 'MASTER', 'PUBLISHED', false, false],
        ['ai-pending', 'DE', 'MASTER', 'PENDING_REVIEW', true, false],
        ['manual-pending', 'DE', 'MASTER', 'PENDING_REVIEW', true, false],
        ['ai-archived', 'DE', 'MASTER', 'ARCHIVED', true, false],
      ] as const) {
        const input = scholarshipInputSchema.parse({
          slug: prefix + '-' + suffix,
          title: 'Synthetic detail test ' + suffix,
          providerName: 'Fictional Compatibility University',
          providerType: 'UNIVERSITY',
          hostCountry: country,
          hostRegion: country === 'CA' ? 'NORTH_AMERICA' : 'EUROPE',
          degreeLevels: [degree],
          fundingType: 'FULL',
          englishRequirement: 'NOT_SPECIFIED',
          summary: 'Synthetic local fixture, not a real scholarship.',
          description:
            'Disposable local test record. Not an actual application opportunity.',
          officialUrl: 'https://example.invalid/test',
          source: suffix.startsWith('ai-') ? 'AI_PIPELINE' : 'MANUAL',
          status,
          isSample: sample,
          applicationDetails:
            'Explicit combined notes before migration rollback.',
        });
        const row = await prisma.scholarship.create({
          data: {
            ...input,
            deadline: expired ? new Date('2000-01-01') : null,
            dedupeKey: input.slug,
            publishedAt: new Date(),
          },
        });
        if (suffix === 'main') id = row.id;
      }
      // Only this dedicated local database is altered; other integration suites are isolated.
      await prisma.$executeRaw`ALTER TABLE "Scholarship" DROP COLUMN "applicationDetails"`;
    });
    afterAll(async () => {
      await prisma.$executeRaw`ALTER TABLE "Scholarship" ADD COLUMN IF NOT EXISTS "applicationDetails" TEXT NOT NULL DEFAULT ''`;
      await prisma.scholarship.deleteMany({
        where: { slug: { startsWith: prefix } },
      });
      await prisma.$disconnect();
    });
    it('returns details, id lookup and discovery with an empty notes default before migration', async () => {
      const response = await request(app)
        .get('/api/v1/scholarships/' + prefix + '-main')
        .expect(200);
      expect(response.body.applicationDetails).toBe('');
      expect(response.body.id).toBe(id);
      expect(response.body).not.toHaveProperty('postedById');
      expect((await repo.byId(id))?.applicationDetails).toBe('');
      const list = await repo.list(
        filterSchema.parse({ q: 'Synthetic detail test' }),
      );
      expect(list.items.length).toBeGreaterThan(0);
      expect(list.items.every((row) => row.applicationDetails === '')).toBe(
        true,
      );
      const evidence = await assistantRepository.search(
        filterSchema.parse({ q: 'Synthetic detail test' }),
      );
      expect(evidence).toHaveLength(1);
      expect(evidence[0].applicationDetails).toBe('');
    });
    it('keeps related country/degree, status, expiry and sample guards without the new column', async () => {
      const response = await request(app)
        .get('/api/v1/scholarships/' + prefix + '-main/related')
        .expect(200);
      expect(
        response.body.map((row: { slug: string }) => row.slug).sort(),
      ).toEqual([prefix + '-same-country', prefix + '-same-degree'].sort());
      await request(app)
        .get('/api/v1/scholarships/' + prefix + '-draft')
        .expect(404);
      await request(app)
        .get('/api/v1/scholarships/' + prefix + '-expired')
        .expect(410);
      await request(app)
        .get(
          '/api/v1/scholarships/' +
            encodeURIComponent("x'; DROP TABLE Scholarship;--"),
        )
        .expect(400);
      expect(await repo.bySlug("x'; DROP TABLE Scholarship;--")).toBeNull();
    });
    it('loads the shared AI recommendation queue without the new column and keeps source/status/auth guards', async () => {
      const rows = await recommendationRepository.pending();
      expect(rows.map((row) => row.slug)).toEqual([prefix + '-ai-pending']);
      expect(rows[0].applicationDetails).toBe('');
      expect((await recommendationRepository.byId(rows[0].id))?.id).toBe(
        rows[0].id,
      );
      const manual = await repo.bySlug(prefix + '-manual-pending');
      const archived = await repo.bySlug(prefix + '-ai-archived');
      expect(await recommendationRepository.byId(manual!.id)).toBeNull();
      expect(await recommendationRepository.byId(archived!.id)).toBeNull();
      await request(app).get('/api/v1/admin/recommendations').expect(401);
      for (const role of ['ADMIN', 'EDITOR'] as const) {
        const actor = await prisma.adminUser.create({
          data: {
            email: prefix + '-' + role + '@example.invalid',
            passwordHash: 'unused-test-only',
            role,
          },
        });
        try {
          const response = await request(app)
            .get('/api/v1/admin/recommendations')
            .set('Cookie', 'scholara_admin=' + signAdmin(actor.id))
            .expect(200);
          expect(
            response.body.map((row: { slug: string }) => row.slug),
          ).toEqual([prefix + '-ai-pending']);
        } finally {
          await prisma.adminUser.delete({ where: { id: actor.id } });
        }
      }
    });
    it('preserves combined notes once the migration is applied', async () => {
      await prisma.$executeRaw`ALTER TABLE "Scholarship" ADD COLUMN "applicationDetails" TEXT NOT NULL DEFAULT ''`;
      // Schema deployment restarts the API and its prepared-statement connections.
      await prisma.$disconnect();
      await prisma.scholarship.update({
        where: { id },
        data: {
          applicationDetails:
            'Coverage and documents explicitly supplied by the editor.',
        },
      });
      const response = await request(app)
        .get('/api/v1/scholarships/' + prefix + '-main')
        .expect(200);
      expect(response.body.applicationDetails).toBe(
        'Coverage and documents explicitly supplied by the editor.',
      );
    });
  },
);
