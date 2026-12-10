import { prisma } from '../db';
export const recommendationRepository = {
  pending: () =>
    prisma.scholarship.findMany({
      where: { source: 'AI_PIPELINE', status: 'PENDING_REVIEW' },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 100,
    }),
  byId: (id: string) =>
    prisma.scholarship.findFirst({
      where: { id, source: 'AI_PIPELINE', status: 'PENDING_REVIEW' },
    }),
  moderate: (id: string, approve: boolean) =>
    prisma.scholarship.updateMany({
      where: { id, source: 'AI_PIPELINE', status: 'PENDING_REVIEW' },
      data: {
        status: approve ? 'PUBLISHED' : 'ARCHIVED',
        ...(approve ? { publishedAt: new Date() } : {}),
      },
    }),
  banner: (id: string, bannerImageUrl: string) =>
    prisma.scholarship.updateMany({
      where: { id, source: 'AI_PIPELINE', status: 'PENDING_REVIEW' },
      data: { bannerImageUrl },
    }),
  async status() {
    const [enabledSources, lastRun, pending] = await Promise.all([
      prisma.ingestionSource.count({ where: { enabled: true } }),
      prisma.ingestionRun.findFirst({
        orderBy: { startedAt: 'desc' },
        select: {
          startedAt: true,
          finishedAt: true,
          fetched: true,
          extracted: true,
          failed: true,
        },
      }),
      prisma.scholarship.count({
        where: { source: 'AI_PIPELINE', status: 'PENDING_REVIEW' },
      }),
    ]);
    const drafts = await prisma.aiDraft.count({
      where: { status: 'PENDING_REVIEW' },
    });
    return { enabledSources, lastRun, pending: pending + drafts };
  },
};
