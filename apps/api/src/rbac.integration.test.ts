import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import argon2 from 'argon2';
vi.mock('./db', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const url =
    process.env.TEST_DATABASE_URL ?? 'postgresql://unused@localhost/unused';
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname))
    throw new Error('Use isolated localhost PostgreSQL');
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
import { scholarshipRepository } from './repositories/scholarships';
import { signAdmin } from './services/auth';
import { scholarshipInputSchema } from '@scholara/shared';
const app = createApp(),
  origin = 'http://localhost:3000',
  prefix = 'rbac-' + Date.now();
let adminId = '',
  editorId = '',
  otherId = '',
  itemId = '';
const token = (id: string, version = 0) =>
  'scholara_admin=' + signAdmin(id, version);
const password = 'synthetic-rbac-test-password';
const input = () =>
  scholarshipInputSchema.parse({
    title: 'Preview RBAC ' + prefix,
    slug: 'sample-' + prefix,
    providerName: 'Sample RBAC Institute',
    providerType: 'UNIVERSITY',
    hostCountry: 'DE',
    hostRegion: 'EUROPE',
    degreeLevels: ['MASTER'],
    fundingType: 'FULL',
    summary: 'Fictional scholarship for authorization tests only.',
    description:
      'This fictional scholarship is a private test fixture, not an opportunity.',
    officialUrl: 'https://example.com/preview',
    englishRequirement: 'NOT_SPECIFIED',
    isSample: true,
    status: 'DRAFT',
  });
describe.runIf(!!process.env.TEST_DATABASE_URL)(
  'real staff authorization boundaries',
  () => {
    beforeAll(async () => {
      const hash = await argon2.hash(password, { type: argon2.argon2id });
      for (const [role, name] of [
        ['ADMIN', 'Admin'],
        ['EDITOR', 'Editor A'],
        ['EDITOR', 'Editor B'],
      ] as const) {
        const row = await prisma.adminUser.create({
          data: {
            email:
              name.replaceAll(' ', '').toLowerCase() +
              '-' +
              prefix +
              '@example.invalid',
            name,
            passwordHash: hash,
            role,
          },
        });
        if (role === 'ADMIN') adminId = row.id;
        else if (!editorId) editorId = row.id;
        else otherId = row.id;
      }
    });
    afterAll(async () => {
      await prisma.scholarship.deleteMany({
        where: { slug: { startsWith: 'sample-' + prefix } },
      });
      await prisma.inquiry.deleteMany({
        where: { email: prefix + '@example.invalid' },
      });
      await prisma.faq.deleteMany({
        where: { question: { contains: prefix } },
      });
      await prisma.adminUser.deleteMany({
        where: { email: { contains: prefix } },
      });
      await prisma.$disconnect();
    });
    it('records original authorship on an editor draft', async () => {
      const r = await request(app)
        .post('/api/v1/admin/scholarships')
        .set('Origin', origin)
        .set('Cookie', token(editorId))
        .send(input());
      expect(r.status).toBe(201);
      itemId = r.body.item.id;
      expect(r.body.item.postedById).toBe(editorId);
      expect(r.body.item.postedByName).toBe('Editor A');
    });
    it('limits lists and reads to the editor’s own unpublished submissions', async () => {
      const own = await request(app)
        .get('/api/v1/admin/scholarships')
        .set('Cookie', token(editorId));
      expect(
        own.body.items.every(
          (v: { postedById: string }) => v.postedById === editorId,
        ),
      ).toBe(true);
      expect(
        (
          await request(app)
            .get('/api/v1/admin/scholarships/' + itemId)
            .set('Cookie', token(otherId))
        ).status,
      ).toBe(404);
      expect(
        (
          await request(app)
            .get('/api/v1/admin/scholarships')
            .set('Cookie', token(otherId))
        ).body.items,
      ).toEqual([]);
    });
    it('rejects cross-owner edits and forged publishing/ownership', async () => {
      expect(
        (
          await request(app)
            .put('/api/v1/admin/scholarships/' + itemId)
            .set('Origin', origin)
            .set('Cookie', token(otherId))
            .send(input())
        ).status,
      ).toBe(404);
      expect(
        (
          await request(app)
            .put('/api/v1/admin/scholarships/' + itemId)
            .set('Origin', origin)
            .set('Cookie', token(editorId))
            .send({ ...input(), status: 'PUBLISHED' })
        ).status,
      ).toBe(403);
      expect(
        (
          await request(app)
            .post('/api/v1/admin/scholarships')
            .set('Origin', origin)
            .set('Cookie', token(editorId))
            .send({ ...input(), postedById: adminId })
        ).status,
      ).toBe(400);
    });
    it.each([
      '/staff',
      '/settings',
      '/moderation',
      '/analytics',
      '/ingestion/sources',
      '/faqs',
      '/inquiries',
    ])('blocks admin-only GET %s', async (path) => {
      expect(
        (
          await request(app)
            .get('/api/v1/admin' + path)
            .set('Cookie', token(editorId))
        ).status,
      ).toBe(403);
    });
    it('blocks deletion, verification and staff creation by Editors', async () => {
      for (const suffix of ['/verify', '']) {
        const r = suffix
          ? request(app).post('/api/v1/admin/scholarships/' + itemId + suffix)
          : request(app).delete('/api/v1/admin/scholarships/' + itemId);
        expect(
          (await r.set('Origin', origin).set('Cookie', token(editorId))).status,
        ).toBe(403);
      }
      expect(
        (
          await request(app)
            .post('/api/v1/admin/staff')
            .set('Origin', origin)
            .set('Cookie', token(editorId))
            .send({})
        ).status,
      ).toBe(403);
    });
    it('accepts submission, permits admin approval and prevents later editor edits', async () => {
      const submit = await request(app)
        .put('/api/v1/admin/scholarships/' + itemId)
        .set('Origin', origin)
        .set('Cookie', token(editorId))
        .send({ ...input(), status: 'PENDING_REVIEW' });
      expect(submit.status).toBe(200);
      expect(
        (
          await request(app)
            .post('/api/v1/admin/moderation/' + itemId + '/approve')
            .set('Origin', origin)
            .set('Cookie', token(adminId))
        ).status,
      ).toBe(200);
      expect(
        (
          await request(app)
            .put('/api/v1/admin/scholarships/' + itemId)
            .set('Origin', origin)
            .set('Cookie', token(editorId))
            .send(input())
        ).status,
      ).toBe(404);
      const publicItem = await request(app).get(
        '/api/v1/scholarships/' + input().slug,
      );
      expect(publicItem.status).toBe(200);
      expect(publicItem.body).not.toHaveProperty('postedById');
      expect(publicItem.body).not.toHaveProperty('postedByName');
      await expect(
        scholarshipRepository.updateOwned(itemId, editorId, {
          status: 'DRAFT',
        }),
      ).rejects.toMatchObject({ code: 'P2025' });
      const publicList = await request(app).get('/api/v1/scholarships');
      expect(
        publicList.body.items.every(
          (s: Record<string, unknown>) =>
            !('postedById' in s) && !('postedByName' in s),
        ),
      ).toBe(true);
    });
    it('suspension, activation and revocation invalidate old sessions', async () => {
      const old = token(editorId);
      expect(
        (
          await request(app)
            .put('/api/v1/admin/staff/' + editorId + '/status')
            .set('Origin', origin)
            .set('Cookie', token(adminId))
            .send({ status: 'SUSPENDED' })
        ).status,
      ).toBe(200);
      expect(
        (await request(app).get('/api/v1/admin/auth/me').set('Cookie', old))
          .status,
      ).toBe(401);
      expect(
        (
          await request(app)
            .post('/api/v1/admin/auth/login')
            .set('Origin', origin)
            .send({ email: 'editora-' + prefix + '@example.invalid', password })
        ).status,
      ).toBe(401);
      await request(app)
        .put('/api/v1/admin/staff/' + editorId + '/status')
        .set('Origin', origin)
        .set('Cookie', token(adminId))
        .send({ status: 'ACTIVE' });
      expect(
        (await request(app).get('/api/v1/admin/auth/me').set('Cookie', old))
          .status,
      ).toBe(401);
      const current = await prisma.adminUser.findUniqueOrThrow({
        where: { id: editorId },
      });
      expect(
        (
          await request(app)
            .get('/api/v1/admin/auth/me')
            .set('Cookie', token(editorId, current.sessionVersion))
        ).status,
      ).toBe(200);
      await request(app)
        .put('/api/v1/admin/staff/' + editorId + '/status')
        .set('Origin', origin)
        .set('Cookie', token(adminId))
        .send({ status: 'REVOKED' });
      expect(
        (
          await request(app)
            .get('/api/v1/admin/auth/me')
            .set('Cookie', token(editorId, current.sessionVersion))
        ).status,
      ).toBe(401);
      expect(
        (await prisma.scholarship.findUniqueOrThrow({ where: { id: itemId } }))
          .postedByName,
      ).toBe('Editor A');
    });
    it('creates Editor-only accounts, enforces first-login password change, and revokes reset sessions', async () => {
      const r = await request(app)
        .post('/api/v1/admin/staff')
        .set('Origin', origin)
        .set('Cookie', token(adminId))
        .send({
          name: 'New Editor',
          email: 'new-' + prefix + '@example.invalid',
          temporaryPassword: password,
        });
      expect(r.status).toBe(201);
      expect(r.body.role).toBe('EDITOR');
      expect(r.body).not.toHaveProperty('passwordHash');
      const id = r.body.id;
      expect(
        (
          await request(app)
            .get('/api/v1/admin/scholarships')
            .set('Cookie', token(id))
        ).status,
      ).toBe(403);
      const changed = await request(app)
        .post('/api/v1/admin/auth/password')
        .set('Origin', origin)
        .set('Cookie', token(id))
        .send({ currentPassword: password, newPassword: password + '-new' });
      expect(changed.status).toBe(204);
      expect(
        (
          await request(app)
            .get('/api/v1/admin/auth/me')
            .set('Cookie', token(id))
        ).status,
      ).toBe(401);
      expect(
        (
          await request(app)
            .get('/api/v1/admin/scholarships')
            .set('Cookie', token(id, 1))
        ).status,
      ).toBe(200);
      await request(app)
        .post('/api/v1/admin/staff/' + id + '/password')
        .set('Origin', origin)
        .set('Cookie', token(adminId))
        .send({ temporaryPassword: password + '-reset' });
      expect(
        (
          await request(app)
            .get('/api/v1/admin/auth/me')
            .set('Cookie', token(id, 1))
        ).status,
      ).toBe(401);
    });
    it('keeps FAQs and private inquiries administrator-controlled', async () => {
      const faq = await request(app)
        .post('/api/v1/admin/faqs')
        .set('Origin', origin)
        .set('Cookie', token(adminId))
        .send({
          question: 'Question ' + prefix,
          answer: 'Answer used for a controlled test only.',
          published: false,
        });
      expect(faq.status).toBe(201);
      expect(
        (await request(app).get('/api/v1/faqs')).body.some(
          (v: { id: string }) => v.id === faq.body.id,
        ),
      ).toBe(false);
      const sent = await request(app)
        .post('/api/v1/inquiries')
        .set('Origin', origin)
        .send({
          name: 'Test Contact',
          email: prefix + '@example.invalid',
          message: 'A private support inquiry for tests only.',
        });
      expect(sent.status).toBe(201);
      expect(sent.body).toEqual({ received: true });
      const data = await request(app)
        .get('/api/v1/admin/inquiries')
        .set('Cookie', token(adminId));
      expect(
        data.body.some(
          (v: { email: string }) => v.email === prefix + '@example.invalid',
        ),
      ).toBe(true);
    });
  },
);
