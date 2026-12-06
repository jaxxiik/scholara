import { prisma } from '../db';
import { AppError } from '../errors';
export type ProvisionInput = {
  admin: { email: string; name: string; passwordHash: string };
  editor?: { email: string; name: string; passwordHash: string };
  resetAdminPassword: boolean;
};
export const accountSetupRepository = {
  provision(input: ProvisionInput) {
    return prisma.$transaction(async (tx) => {
      const admin = await tx.adminUser.findUnique({
        where: { email: input.admin.email },
      });
      const editor = input.editor
        ? await tx.adminUser.findUnique({
            where: { email: input.editor.email },
          })
        : null;
      if (
        admin &&
        (admin.role !== 'ADMIN' ||
          (input.resetAdminPassword && admin.status !== 'ACTIVE'))
      )
        throw new AppError(
          409,
          'Admin email belongs to a different role or inactive account',
        );
      if (editor && editor.role !== 'EDITOR')
        throw new AppError(409, 'Demo email belongs to a different role');
      let adminResult: 'CREATED' | 'UNCHANGED' | 'PASSWORD_RESET' = 'UNCHANGED';
      if (!admin) {
        await tx.adminUser.create({
          data: { ...input.admin, role: 'ADMIN', mustChangePassword: false },
        });
        adminResult = 'CREATED';
      } else if (input.resetAdminPassword) {
        await tx.adminUser.update({
          where: { id: admin.id, role: 'ADMIN', status: 'ACTIVE' },
          data: {
            passwordHash: input.admin.passwordHash,
            mustChangePassword: false,
            sessionVersion: { increment: 1 },
          },
        });
        adminResult = 'PASSWORD_RESET';
      }
      let editorResult: 'CREATED' | 'UNCHANGED' | 'NOT_CONFIGURED' =
        input.editor ? 'UNCHANGED' : 'NOT_CONFIGURED';
      if (input.editor && !editor) {
        await tx.adminUser.create({
          data: { ...input.editor, role: 'EDITOR', mustChangePassword: true },
        });
        editorResult = 'CREATED';
      }
      return { admin: adminResult, demoStaff: editorResult };
    });
  },
};
