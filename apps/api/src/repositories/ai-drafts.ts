import { prisma } from '../db';
import { Prisma } from '@prisma/client';
import { AppError } from '../errors';
import { dedupeKey, normalizeSource } from '../utils/dedupe';
import type {
  AiExtraction,
  ScholarshipInput,
  StaffActor,
} from '@scholara/shared';
export const aiDraftRepository = {
  pending: () =>
    prisma.aiDraft.findMany({
      where: { status: 'PENDING_REVIEW' },
      orderBy: { createdAt: 'asc' },
      take: 100,
    }),
  byId: (id: string) =>
    prisma.aiDraft.findFirst({ where: { id, status: 'PENDING_REVIEW' } }),
  insert: (
    sourceUrl: string,
    extraction: AiExtraction,
    bannerImageUrl: string | null,
  ) =>
    prisma.aiDraft.create({
      data: {
        sourceUrl: normalizeSource(sourceUrl),
        extraction: extraction as unknown as Prisma.InputJsonValue,
        bannerImageUrl,
      },
    }),
  reject: (id: string) =>
    prisma.aiDraft.updateMany({
      where: { id, status: 'PENDING_REVIEW' },
      data: { status: 'ARCHIVED', reviewedAt: new Date() },
    }),
  approve: (
    id: string,
    input: ScholarshipInput,
    actor: StaffActor,
    sourceUrl: string,
    confidence: number,
  ) =>
    prisma.$transaction(async (tx) => {
      const claimed = await tx.aiDraft.updateMany({
        where: { id, status: 'PENDING_REVIEW' },
        data: { status: 'PUBLISHED', reviewedAt: new Date() },
      });
      if (!claimed.count)
        throw new AppError(409, 'Another reviewer already handled this draft');
      return tx.scholarship.create({
        data: {
          ...input,
          source: 'AI_PIPELINE',
          sourceUrl,
          aiConfidence: confidence,
          status: 'PUBLISHED',
          dedupeKey: dedupeKey(input),
          deadline: input.deadline ? new Date(input.deadline) : null,
          publishedAt: new Date(),
          postedById: actor.id,
          postedByName: actor.name ?? actor.email,
        },
      });
    }),
};
