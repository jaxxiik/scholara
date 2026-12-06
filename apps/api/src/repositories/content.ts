import { prisma } from '../db';
import type { FaqEntry } from '@scholara/shared';
export const contentRepository = {
  faqs: (admin = false) =>
    prisma.faq.findMany({
      where: admin ? {} : { published: true },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      take: 100,
    }),
  faq: (input: Omit<FaqEntry, 'id'>, id?: string) =>
    id
      ? prisma.faq.update({ where: { id }, data: input })
      : prisma.faq.create({ data: input }),
  deleteFaq: (id: string) => prisma.faq.delete({ where: { id } }),
  inquiry: (data: { name: string; email: string; message: string }) =>
    prisma.inquiry.create({ data, select: { id: true } }),
  inquiries: () =>
    prisma.inquiry.findMany({ take: 100, orderBy: { createdAt: 'desc' } }),
  resolve: (id: string, resolved: boolean) =>
    prisma.inquiry.update({ where: { id }, data: { resolved } }),
};
