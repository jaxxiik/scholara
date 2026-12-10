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
vi.mock('./providers/email', () => ({
  emailProvider: {
    mode: 'dry-run',
    send: vi.fn().mockResolvedValue({ id: 'test-email' }),
  },
}));
import { prisma } from './db';
import { createApp } from './app';
import { emailProvider } from './providers/email';
import { dispatchNewsletter, confirmSubscription } from './services/newsletter';
import { scholarshipInputSchema } from '@scholara/shared';
const prefix = 'newsletter-test-' + Date.now(),
  email = prefix + '@example.invalid';
const app = createApp();
const messages = () =>
  vi.mocked(emailProvider.send).mock.calls.map(([message]) => message);
async function award(
  suffix: string,
  status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' = 'PUBLISHED',
  isSample = false,
  expired = false,
) {
  const input = scholarshipInputSchema.parse({
    slug: prefix + '-' + suffix,
    title: 'Synthetic newsletter test ' + suffix,
    providerName: 'Fictional Test University',
    providerType: 'UNIVERSITY',
    hostCountry: 'DE',
    hostRegion: 'EUROPE',
    degreeLevels: ['MASTER', 'PHD'],
    fundingType: 'FULL',
    englishRequirement: 'NOT_SPECIFIED',
    summary: 'Synthetic test listing, not a real scholarship.',
    description: 'Only a disposable local database test fixture.',
    officialUrl: 'https://example.invalid/test',
    status,
    isSample,
    applicationDetails:
      'Covered: Not specified.\nStudents pay: Not specified.\nDocuments: Not specified.',
  });
  return prisma.scholarship.create({
    data: {
      ...input,
      deadline: expired ? new Date('2000-01-01') : null,
      dedupeKey: prefix + '-' + suffix,
    },
  });
}
describe.runIf(!!process.env.TEST_DATABASE_URL)(
  'newsletter confirmation and transactional publication outbox',
  () => {
    beforeAll(async () => {
      await prisma.newsletterSubscriber.deleteMany({ where: { email } });
    });
    afterAll(async () => {
      await prisma.newsletterSubscriber.deleteMany({ where: { email } });
      await prisma.scholarship.deleteMany({
        where: { slug: { startsWith: prefix } },
      });
      await prisma.$disconnect();
    });
    it('validates Origin and consent without accepting unsolicited subscriptions', async () => {
      await request(app)
        .post('/api/v1/newsletter/subscribe')
        .send({ name: 'Reader', email, consent: true })
        .expect(403);
      await request(app)
        .post('/api/v1/newsletter/subscribe')
        .set('Origin', 'http://localhost:3000')
        .send({ name: 'Reader', email, consent: false })
        .expect(400);
    });
    it('confirms privately, sends only new eligible publications once, and honors unsubscribe and failures', async () => {
      const existing = await award('before-subscription');
      const response = await request(app)
        .post('/api/v1/newsletter/subscribe')
        .set('Origin', 'http://localhost:3000')
        .send({ name: '<Reader & Test>', email, consent: true })
        .expect(202);
      expect(response.body.dryRun).toBe(true);
      const confirmation = messages().find(
        (m) => m.to === email && m.subject.includes('Confirm'),
      )!;
      expect(confirmation.html).toContain('&lt;Reader &amp; Test&gt;');
      const token = confirmation.html.match(
        /newsletter\/confirm\?token=([a-f0-9]{64})/,
      )![1];
      const pending = await prisma.newsletterSubscriber.findUniqueOrThrow({
        where: { email },
      });
      expect(pending.status).toBe('PENDING');
      expect(pending.confirmationHash).not.toBe(token);
      await award('pending-subscriber');
      expect(
        await prisma.newsletterDelivery.count({
          where: { subscriberId: pending.id, kind: 'PUBLICATION' },
        }),
      ).toBe(0);
      await request(app)
        .post('/api/v1/newsletter/confirm')
        .set('Origin', 'http://localhost:3000')
        .send({ token })
        .expect(200);
      await expect(confirmSubscription(token)).rejects.toMatchObject({
        status: 400,
      });
      // Simulate a record that existed before the migration: editing it must not notify.
      await prisma.newsletterPublication.delete({
        where: { scholarshipId: existing.id },
      });
      await prisma.scholarship.update({
        where: { id: existing.id },
        data: { status: 'PUBLISHED', title: 'An edited existing publication' },
      });
      await award('sample', 'PUBLISHED', true);
      await award('expired', 'PUBLISHED', false, true);
      await award('draft', 'DRAFT');
      const published = await award('new-publication');
      const moderated = await award('moderation', 'PENDING_REVIEW');
      await prisma.scholarship.updateMany({
        where: { id: moderated.id, status: 'PENDING_REVIEW' },
        data: { status: 'PUBLISHED' },
      });
      expect(
        await prisma.newsletterDelivery.count({
          where: { subscriberId: pending.id, kind: 'PUBLICATION' },
        }),
      ).toBe(2);
      await prisma.scholarship.update({
        where: { id: published.id },
        data: { title: 'Synthetic edited title' },
      });
      await prisma.scholarship.update({
        where: { id: published.id },
        data: { status: 'DRAFT' },
      });
      await prisma.scholarship.update({
        where: { id: published.id },
        data: { status: 'PUBLISHED' },
      });
      expect(
        await prisma.newsletterDelivery.count({
          where: { subscriberId: pending.id, kind: 'PUBLICATION' },
        }),
      ).toBe(2);
      const calls = vi.mocked(emailProvider.send).mock.calls.length;
      await dispatchNewsletter();
      await dispatchNewsletter();
      expect(vi.mocked(emailProvider.send).mock.calls.length - calls).toBe(2);
      expect(
        messages().filter(
          (m) => m.to === email && m.subject.startsWith('New scholarship'),
        ),
      ).toHaveLength(2);
      const retryAward = await award('retry');
      vi.mocked(emailProvider.send).mockRejectedValueOnce(
        new Error('Simulated provider outage'),
      );
      await dispatchNewsletter();
      const retry = await prisma.newsletterDelivery.findFirstOrThrow({
        where: { subscriberId: pending.id, scholarshipId: retryAward.id },
      });
      expect(retry.sentAt).toBeNull();
      expect(retry.attempts).toBe(1);
      expect(retry.lastError).toBe('Email provider unavailable');
      const frozen = messages().find((m) => m.idempotencyKey === retry.key)!;
      await prisma.scholarship.update({
        where: { id: retryAward.id },
        data: { title: 'Edited after a failed delivery' },
      });
      await prisma.newsletterDelivery.update({
        where: { id: retry.id },
        data: { retryAt: new Date(0) },
      });
      await dispatchNewsletter();
      const retried = messages().filter((m) => m.idempotencyKey === retry.key);
      expect(retried.at(-1)?.html).toBe(frozen.html);
      expect(
        (
          await prisma.newsletterDelivery.findUniqueOrThrow({
            where: { id: retry.id },
          })
        ).sentAt,
      ).not.toBeNull();
      await award('queued-before-unsubscribe');
      await request(app)
        .post('/api/v1/newsletter/unsubscribe')
        .set('Origin', 'http://localhost:3000')
        .send({ token: pending.unsubscribeToken })
        .expect(200);
      await award('after-unsubscribe');
      await dispatchNewsletter();
      expect(
        (
          await prisma.newsletterSubscriber.findUniqueOrThrow({
            where: { email },
          })
        ).status,
      ).toBe('UNSUBSCRIBED');
      expect(
        messages().some(
          (m) =>
            m.to === email &&
            /queued-before-unsubscribe|after-unsubscribe/.test(m.html),
        ),
      ).toBe(false);
    });
  },
);
