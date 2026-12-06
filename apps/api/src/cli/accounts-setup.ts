import 'dotenv/config';
import { setupAccounts } from '../services/account-setup';
import { prisma } from '../db';
async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== '--reset-admin-password'))
    throw Error('Unsupported argument');
  const result = await setupAccounts(
    process.env,
    args.includes('--reset-admin-password'),
  );
  console.log(
    'Admin: ' + result.admin + '. Demo Editor: ' + result.demoStaff + '.',
  );
  console.log(
    'Existing Editor passwords and access status are never overwritten. New Editors must change their temporary password at first sign-in.',
  );
}
main()
  .catch(() => {
    console.error(
      'Account setup failed. Check API .env credentials (different emails/passwords; passwords 12–256 characters), database migrations and existing account roles/status. No credentials are printed.',
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
