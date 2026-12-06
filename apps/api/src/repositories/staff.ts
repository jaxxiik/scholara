import { prisma } from '../db';
const safeSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  mustChangePassword: true,
  lastLoginAt: true,
  createdAt: true,
} as const;
export const staffRepository = {
  list: () =>
    prisma.adminUser.findMany({
      select: safeSelect,
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  byId: (id: string) => prisma.adminUser.findUnique({ where: { id } }),
  create: (data: { name: string; email: string; passwordHash: string }) =>
    prisma.adminUser.create({
      data: { ...data, role: 'EDITOR', mustChangePassword: true },
      select: safeSelect,
    }),
  status: (id: string, status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED') =>
    prisma.adminUser.update({
      where: { id, role: 'EDITOR', status: { not: 'REVOKED' } },
      data: { status, sessionVersion: { increment: 1 } },
      select: safeSelect,
    }),
  reset: (id: string, passwordHash: string) =>
    prisma.adminUser.update({
      where: { id, role: 'EDITOR', status: { not: 'REVOKED' } },
      data: {
        passwordHash,
        mustChangePassword: true,
        sessionVersion: { increment: 1 },
      },
      select: safeSelect,
    }),
  changePassword: (id: string, previousHash: string, passwordHash: string) =>
    prisma.adminUser.update({
      where: { id, passwordHash: previousHash, status: 'ACTIVE' },
      data: {
        passwordHash,
        mustChangePassword: false,
        sessionVersion: { increment: 1 },
      },
      select: safeSelect,
    }),
};
