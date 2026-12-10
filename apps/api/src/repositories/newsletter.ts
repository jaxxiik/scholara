import { prisma } from '../db';
export const newsletterRepository = {
  async request(
    input: { name: string; email: string },
    token: string,
    confirmationHash: string,
    unsubscribeToken: string,
    now = new Date(),
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.newsletterSubscriber.upsert({
        where: { email: input.email },
        create: { ...input, unsubscribeToken, lastRequestedAt: new Date(0) },
        update: {},
      });
      const claimed = await tx.newsletterSubscriber.updateMany({
        where: {
          email: input.email,
          status: { not: 'ACTIVE' },
          lastRequestedAt: { lt: new Date(now.getTime() - 15 * 60000) },
        },
        data: {
          name: input.name,
          status: 'PENDING',
          confirmationHash,
          confirmationExpiresAt: new Date(now.getTime() + 24 * 3600000),
          lastRequestedAt: now,
        },
      });
      if (!claimed.count) return;
      const subscriber = await tx.newsletterSubscriber.findUniqueOrThrow({
        where: { email: input.email },
      });
      await tx.newsletterDelivery.create({
        data: {
          subscriberId: subscriber.id,
          key: 'confirmation:' + confirmationHash,
          kind: 'CONFIRMATION',
          token,
        },
      });
    });
  },
  confirm: (confirmationHash: string) =>
    prisma.newsletterSubscriber.updateMany({
      where: {
        confirmationHash,
        status: 'PENDING',
        confirmationExpiresAt: { gt: new Date() },
      },
      data: {
        status: 'ACTIVE',
        confirmedAt: new Date(),
        confirmationHash: null,
        confirmationExpiresAt: null,
      },
    }),
  async unsubscribe(token: string) {
    await prisma.$transaction(async (tx) => {
      await tx.newsletterSubscriber.updateMany({
        where: { unsubscribeToken: token },
        data: {
          status: 'UNSUBSCRIBED',
          confirmationHash: null,
          confirmationExpiresAt: null,
        },
      });
      // Suppress queued deliveries immediately; retain the email for suppression.
      await tx.newsletterDelivery.updateMany({
        where: { subscriber: { unsubscribeToken: token }, sentAt: null },
        data: {
          sentAt: new Date(),
          completedAs: 'SKIPPED',
          token: null,
          subject: null,
          html: null,
        },
      });
    });
  },
  pending: (limit: number) =>
    prisma.newsletterDelivery.findMany({
      where: {
        sentAt: null,
        retryAt: { lte: new Date() },
        attempts: { lt: 6 },
      },
      select: { id: true },
      orderBy: { createdAt: 'asc' },
      take: limit,
    }),
  current: (id: string) =>
    prisma.newsletterDelivery.findUnique({
      where: { id },
      include: { subscriber: true, scholarship: true },
    }),
  snapshot: (id: string, subject: string, html: string) =>
    prisma.newsletterDelivery.update({
      where: { id },
      data: { subject, html },
    }),
  done: (id: string, mode: string) =>
    prisma.newsletterDelivery.update({
      where: { id },
      data: {
        sentAt: new Date(),
        completedAs: mode,
        token: null,
        subject: null,
        html: null,
        lastError: null,
      },
    }),
  failed: (id: string, attempts: number) =>
    prisma.newsletterDelivery.update({
      where: { id },
      data: {
        attempts: { increment: 1 },
        retryAt: new Date(
          Date.now() + Math.min(3600000, 60000 * 2 ** attempts),
        ),
        lastError: 'Email provider unavailable',
      },
    }),
};
