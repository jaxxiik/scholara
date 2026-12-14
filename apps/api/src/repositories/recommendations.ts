import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import { readRecord, type ScholarshipRow } from './scholarships';
export const recommendationRepository = {
  async pending() {
    const rows = await prisma.$queryRaw<ScholarshipRow[]>(Prisma.sql`
      SELECT s.* FROM "Scholarship" s
      WHERE s."source"='AI_PIPELINE'::"ScholarshipSource" AND s."status"='PENDING_REVIEW'::"ScholarshipStatus"
      ORDER BY s."createdAt" ASC, s.id ASC LIMIT 100`);
    return rows.map(readRecord);
  },
  async byId(id: string) {
    const rows = await prisma.$queryRaw<ScholarshipRow[]>(Prisma.sql`
      SELECT s.* FROM "Scholarship" s
      WHERE s.id=${id} AND s."source"='AI_PIPELINE'::"ScholarshipSource" AND s."status"='PENDING_REVIEW'::"ScholarshipStatus"
      LIMIT 1`);
    return rows[0] ? readRecord(rows[0]) : null;
  },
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
