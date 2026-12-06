import argon2 from 'argon2';
import { accountSetupSchema } from '@scholara/shared';
import { accountSetupRepository as repo } from '../repositories/account-setup';
export async function setupAccounts(
  environment: unknown,
  resetAdminPassword = false,
) {
  const input = accountSetupSchema.parse(environment);
  const hash = (password: string) =>
    argon2.hash(password, { type: argon2.argon2id });
  return repo.provision({
    admin: {
      email: input.ADMIN_EMAIL,
      name: input.ADMIN_NAME ?? 'Administrator',
      passwordHash: await hash(input.ADMIN_PASSWORD),
    },
    editor:
      input.DEMO_STAFF_EMAIL && input.DEMO_STAFF_PASSWORD
        ? {
            email: input.DEMO_STAFF_EMAIL,
            name: input.DEMO_STAFF_NAME ?? 'Demo Editor',
            passwordHash: await hash(input.DEMO_STAFF_PASSWORD),
          }
        : undefined,
    resetAdminPassword,
  });
}
