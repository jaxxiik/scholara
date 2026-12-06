import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import argon2 from 'argon2';
vi.mock('./db', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const url =
    process.env.TEST_DATABASE_URL ?? 'postgresql://unused@localhost/unused';
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname))
    throw Error('Isolated localhost database required');
  return { prisma: new PrismaClient({ datasources: { db: { url } } }) };
});
import { prisma } from './db';
import { setupAccounts } from './services/account-setup';
import { staffService } from './services/staff';
import { accountSetupSchema } from '@scholara/shared';
const prefix = 'setup-' + Date.now();
const input = {
  ADMIN_EMAIL: prefix + '@example.invalid',
  ADMIN_PASSWORD: 'synthetic-admin-initial-password',
  ADMIN_NAME: 'Synthetic Admin',
  DEMO_STAFF_EMAIL: prefix + '-editor@example.invalid',
  DEMO_STAFF_PASSWORD: 'synthetic-editor-initial-password',
  DEMO_STAFF_NAME: 'Synthetic Editor',
};
describe.runIf(!!process.env.TEST_DATABASE_URL)(
  'explicit env account provisioning',
  () => {
    beforeAll(async () => {
      await prisma.adminUser.deleteMany({
        where: { email: { startsWith: prefix } },
      });
    });
    afterAll(async () => {
      await prisma.adminUser.deleteMany({
        where: { email: { startsWith: prefix } },
      });
      await prisma.$disconnect();
    });
    it('validates credentials before any mutation, with no default or shared passwords', () => {
      expect(accountSetupSchema.safeParse({}).success).toBe(false);
      expect(
        accountSetupSchema.safeParse({ ...input, DEMO_STAFF_PASSWORD: '' })
          .success,
      ).toBe(false);
      expect(
        accountSetupSchema.safeParse({
          ...input,
          DEMO_STAFF_EMAIL: input.ADMIN_EMAIL,
        }).success,
      ).toBe(false);
      expect(
        accountSetupSchema.safeParse({
          ...input,
          DEMO_STAFF_PASSWORD: input.ADMIN_PASSWORD,
        }).success,
      ).toBe(false);
    });
    it('creates separate hashed Admin and Editor accounts, forcing first-login password replacement', async () => {
      expect(await setupAccounts(input)).toEqual({
        admin: 'CREATED',
        demoStaff: 'CREATED',
      });
      const admin = await prisma.adminUser.findUniqueOrThrow({
          where: { email: input.ADMIN_EMAIL },
        }),
        editor = await prisma.adminUser.findUniqueOrThrow({
          where: { email: input.DEMO_STAFF_EMAIL },
        });
      expect(admin.role).toBe('ADMIN');
      expect(admin.mustChangePassword).toBe(false);
      expect(editor.role).toBe('EDITOR');
      expect(editor.mustChangePassword).toBe(true);
      expect(
        await argon2.verify(admin.passwordHash, input.ADMIN_PASSWORD),
      ).toBe(true);
      expect(
        await argon2.verify(editor.passwordHash, input.DEMO_STAFF_PASSWORD),
      ).toBe(true);
    });
    it('never overwrites an Editor private password or suspension when rerun', async () => {
      const editor = await prisma.adminUser.findUniqueOrThrow({
        where: { email: input.DEMO_STAFF_EMAIL },
      });
      await staffService.changePassword(
        {
          id: editor.id,
          email: editor.email,
          name: editor.name,
          role: editor.role,
          status: editor.status,
          sessionVersion: editor.sessionVersion,
          mustChangePassword: true,
        },
        input.DEMO_STAFF_PASSWORD,
        'staff-private-password-unknown-to-admin',
      );
      await prisma.adminUser.update({
        where: { id: editor.id },
        data: { status: 'SUSPENDED', sessionVersion: { increment: 1 } },
      });
      expect(await setupAccounts(input)).toEqual({
        admin: 'UNCHANGED',
        demoStaff: 'UNCHANGED',
      });
      const after = await prisma.adminUser.findUniqueOrThrow({
        where: { id: editor.id },
      });
      expect(after.status).toBe('SUSPENDED');
      expect(after.mustChangePassword).toBe(false);
      expect(after.sessionVersion).toBe(2);
      expect(
        await argon2.verify(
          after.passwordHash,
          'staff-private-password-unknown-to-admin',
        ),
      ).toBe(true);
      expect(
        await argon2.verify(after.passwordHash, input.DEMO_STAFF_PASSWORD),
      ).toBe(false);
    });
    it('resets Admin password only with the explicit flag, without changing Editor access', async () => {
      const replacement = {
        ...input,
        ADMIN_PASSWORD: 'synthetic-new-admin-password',
      };
      await setupAccounts(replacement);
      const before = await prisma.adminUser.findUniqueOrThrow({
        where: { email: input.ADMIN_EMAIL },
      });
      expect(
        await argon2.verify(before.passwordHash, input.ADMIN_PASSWORD),
      ).toBe(true);
      expect((await setupAccounts(replacement, true)).admin).toBe(
        'PASSWORD_RESET',
      );
      const after = await prisma.adminUser.findUniqueOrThrow({
        where: { email: input.ADMIN_EMAIL },
      });
      expect(
        await argon2.verify(after.passwordHash, replacement.ADMIN_PASSWORD),
      ).toBe(true);
      expect(after.sessionVersion).toBe(before.sessionVersion + 1);
      expect(
        (
          await prisma.adminUser.findUniqueOrThrow({
            where: { email: input.DEMO_STAFF_EMAIL },
          })
        ).status,
      ).toBe('SUSPENDED');
    });
    it('does not promote an existing Editor or reactivate a revoked account', async () => {
      await expect(
        setupAccounts(
          {
            ...input,
            ADMIN_EMAIL: input.DEMO_STAFF_EMAIL,
            DEMO_STAFF_EMAIL: '',
            DEMO_STAFF_PASSWORD: '',
          },
          true,
        ),
      ).rejects.toThrow();
      await prisma.adminUser.update({
        where: { email: input.DEMO_STAFF_EMAIL },
        data: { status: 'REVOKED' },
      });
      await setupAccounts(input);
      expect(
        (
          await prisma.adminUser.findUniqueOrThrow({
            where: { email: input.DEMO_STAFF_EMAIL },
          })
        ).status,
      ).toBe('REVOKED');
    });
  },
);
