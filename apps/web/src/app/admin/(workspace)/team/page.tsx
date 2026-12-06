import { adminApi, requireAdministrator } from '@/lib/admin';
import { Team, type Member } from '@/components/admin/team';
export default async function TeamPage() {
  await requireAdministrator();
  const members = await adminApi<Member[]>('/staff');
  return (
    <>
      <h1>Team &amp; Staff Management</h1>
      <p>
        Editors can prepare their own drafts and submit them for administrator
        verification. Suspended and revoked accounts cannot sign in or use
        existing sessions. Revocation retains attribution records.
      </p>
      <Team members={members} />
    </>
  );
}
