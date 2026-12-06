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
      <p>
        Share this staff sign-in link privately:{' '}
        <a href="/staff/login">
          {process.env.WEB_URL ?? 'http://localhost:3000'}/staff/login
        </a>
        . New Editors set their own password at first sign-in; their password is
        never shown to administrators.
      </p>
      <Team members={members} />
    </>
  );
}
