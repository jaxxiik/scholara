import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import request from 'supertest';
vi.mock('./db', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const url =
    process.env.TEST_DATABASE_URL ?? 'postgresql://unused@localhost/unused';
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname))
    throw Error('Isolated localhost database required');
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});
// Delivery and its shared DB lock are covered by the newsletter integration suite.
vi.mock('./services/newsletter', () => ({
  dispatchAfterPublication: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('./services/revalidate', () => ({
  revalidate: vi.fn().mockResolvedValue(true),
}));
import { prisma } from './db';
import { createApp } from './app';
import { signAdmin } from './services/auth';
import {
  scholarshipInputSchema,
  aiFactsSchema,
  aiExtractionSchema,
} from '@scholara/shared';
const app = createApp(),
  prefix = 'sample-ai-review-' + Date.now(),
  origin = 'http://localhost:3000';
let admin = '',
  editor = '';
const ids: string[] = [];
const cookie = (id: string) => 'scholara_admin=' + signAdmin(id);
describe.runIf(!!process.env.TEST_DATABASE_URL)(
  'shared AI recommendation review',
  () => {
    beforeAll(async () => {
      for (const role of ['ADMIN', 'EDITOR'] as const) {
        const r = await prisma.adminUser.create({
          data: {
            email: prefix + role + '@example.invalid',
            passwordHash: 'unused-test-only',
            role,
          },
        });
        if (role === 'ADMIN') admin = r.id;
        else editor = r.id;
      }
      for (let i = 0; i < 3; i++) {
        const input = scholarshipInputSchema.parse({
          slug: prefix + '-' + i,
          title: 'Sample AI review award ' + i,
          providerName: 'Synthetic University',
          providerType: 'UNIVERSITY',
          hostCountry: 'DE',
          hostRegion: 'EUROPE',
          degreeLevels: ['MASTER'],
          fundingType: 'FULL',
          englishRequirement: 'NOT_SPECIFIED',
          summary: 'Fictional test award, not a real opportunity.',
          description:
            'A fictional scholarship used only in an isolated test database.',
          officialUrl: 'https://example.com/preview',
          status: 'PENDING_REVIEW',
          source: i === 2 ? 'MANUAL' : 'AI_PIPELINE',
          isSample: true,
        });
        const row = await prisma.scholarship.create({
          data: { ...input, dedupeKey: prefix + '-' + i },
        });
        ids.push(row.id);
      }
    });
    afterAll(async () => {
      await prisma.scholarship.deleteMany({
        where: { slug: { startsWith: prefix } },
      });
      await prisma.aiDraft.deleteMany({
        where: { sourceUrl: { contains: prefix } },
      });
      await prisma.adminUser.deleteMany({
        where: { email: { startsWith: prefix } },
      });
      await prisma.$disconnect();
    });
    it('lets staff read AI pending recommendations while keeping manual moderation Admin-only', async () => {
      const r = await request(app)
        .get('/api/v1/admin/recommendations')
        .set('Cookie', cookie(editor));
      expect(r.status).toBe(200);
      expect(r.body.some((v: { id: string }) => v.id === ids[0])).toBe(true);
      expect(r.body.some((v: { id: string }) => v.id === ids[2])).toBe(false);
      expect(
        (
          await request(app)
            .get('/api/v1/admin/moderation')
            .set('Cookie', cookie(editor))
        ).status,
      ).toBe(403);
    });
    it('removes a staff-approved AI item from both queues and rejects later attempts', async () => {
      const path = '/api/v1/admin/recommendations/' + ids[0];
      expect(
        (
          await request(app)
            .post(path + '/approve')
            .set('Origin', origin)
            .set('Cookie', cookie(editor))
        ).status,
      ).toBe(200);
      for (const who of [admin, editor]) {
        const r = await request(app)
          .get('/api/v1/admin/recommendations')
          .set('Cookie', cookie(who));
        expect(r.body.some((v: { id: string }) => v.id === ids[0])).toBe(false);
      }
      expect(
        (
          await request(app)
            .post(path + '/approve')
            .set('Origin', origin)
            .set('Cookie', cookie(admin))
        ).status,
      ).toBe(409);
      expect(
        (await request(app).get(path).set('Cookie', cookie(editor))).status,
      ).toBe(404);
    });
    it('allows exactly one concurrent reviewer to publish an AI item', async () => {
      const results = await Promise.all(
        [admin, editor].map((who) =>
          request(app)
            .post('/api/v1/admin/recommendations/' + ids[1] + '/approve')
            .set('Origin', origin)
            .set('Cookie', cookie(who)),
        ),
      );
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    });
    it('prevents using the shared AI endpoint to publish manually authored work or remote banners', async () => {
      expect(
        (
          await request(app)
            .post('/api/v1/admin/recommendations/' + ids[2] + '/approve')
            .set('Origin', origin)
            .set('Cookie', cookie(editor))
        ).status,
      ).toBe(409);
      expect(
        (
          await request(app)
            .put('/api/v1/admin/recommendations/' + ids[2] + '/banner')
            .set('Origin', origin)
            .set('Cookie', cookie(editor))
            .send({ bannerImageUrl: 'https://evil.example/photo.jpg' })
        ).status,
      ).toBe(400);
    });
    it('cannot manufacture an AI recommendation through a manual Editor submission', async () => {
      const input = scholarshipInputSchema.parse({
        slug: prefix + '-forged',
        title: 'Sample forged AI review award',
        providerName: 'Synthetic University',
        providerType: 'UNIVERSITY',
        hostCountry: 'DE',
        hostRegion: 'EUROPE',
        degreeLevels: ['MASTER'],
        fundingType: 'FULL',
        englishRequirement: 'NOT_SPECIFIED',
        summary: 'Fictional test award, not a real opportunity.',
        description:
          'A fictional scholarship used only in an isolated test database.',
        officialUrl: 'https://example.com/preview',
        status: 'PENDING_REVIEW',
        source: 'AI_PIPELINE',
        isSample: true,
      });
      expect(
        (
          await request(app)
            .post('/api/v1/admin/scholarships')
            .set('Origin', origin)
            .set('Cookie', cookie(editor))
            .send(input)
        ).status,
      ).toBe(403);
    });
    it('keeps incomplete AI facts private and requires full validation before human approval', async () => {
      const extraction = aiExtractionSchema.parse({
        facts: {
          ...Object.fromEntries(
            Object.keys(aiFactsSchema.shape).map((k) => [k, null]),
          ),
          title: 'Sample staged AI award',
        },
        intakeYear: null,
        confidence: 0.9,
        evidence: [],
      });
      const lead = await prisma.aiDraft.create({
        data: { sourceUrl: 'https://example.com/' + prefix, extraction },
      });
      const response = await request(app)
        .get('/api/v1/admin/ai-drafts/' + lead.id)
        .set('Cookie', cookie(editor));
      expect(response.status).toBe(200);
      expect(response.body.missing).toContain('hostCountry');
      expect(response.body.draft).not.toHaveProperty('hostCountry');
      expect(
        (
          await request(app)
            .post('/api/v1/admin/ai-drafts/' + lead.id + '/approve')
            .set('Origin', origin)
            .set('Cookie', cookie(editor))
            .send({
              scholarship: { title: 'Incomplete' },
              reviewConfirmed: true,
            })
        ).status,
      ).toBe(400);
      const input = scholarshipInputSchema.parse({
        slug: prefix + '-completed',
        title: 'Sample completed AI review award',
        providerName: 'Synthetic University',
        providerType: 'UNIVERSITY',
        hostCountry: 'DE',
        hostRegion: 'EUROPE',
        degreeLevels: ['MASTER'],
        fundingType: 'FULL',
        englishRequirement: 'NOT_SPECIFIED',
        summary: 'Fictional test award, not a real opportunity.',
        description:
          'A fictional scholarship used only in an isolated test database.',
        officialUrl: 'https://example.com/preview',
        isSample: true,
      });
      expect(
        (
          await request(app)
            .post('/api/v1/admin/ai-drafts/' + lead.id + '/approve')
            .set('Origin', origin)
            .set('Cookie', cookie(editor))
            .send({
              scholarship: {
                ...input,
                officialUrl: 'http://127.0.0.1/private',
              },
              reviewConfirmed: true,
            })
        ).status,
      ).toBe(400);
      const results = await Promise.all(
        [admin, editor].map((who) =>
          request(app)
            .post('/api/v1/admin/ai-drafts/' + lead.id + '/approve')
            .set('Origin', origin)
            .set('Cookie', cookie(who))
            .send({ scholarship: input, reviewConfirmed: true }),
        ),
      );
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      const published = await prisma.scholarship.findUniqueOrThrow({
        where: { slug: input.slug },
      });
      expect(published.source).toBe('AI_PIPELINE');
      expect(published.sourceUrl).toBe('https://example.com/' + prefix);
      expect(published.aiConfidence).toBe(0.9);
      expect(published.linkVerifiedAt).toBeNull();
      for (const who of [admin, editor]) {
        const r = await request(app)
          .get('/api/v1/admin/ai-drafts')
          .set('Cookie', cookie(who));
        expect(r.body.some((v: { id: string }) => v.id === lead.id)).toBe(
          false,
        );
      }
    });
  },
);
