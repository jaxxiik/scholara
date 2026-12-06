import { requireSession } from '@/lib/admin';
import { PasswordChange } from '@/components/admin/password-change';
import { Logout } from '@/components/admin/logout';
export default async function Password() {
  const admin = await requireSession(true);
  const loginPath = admin.role === 'EDITOR' ? '/staff/login' : '/admin/login';
  return (
    <main className="login card">
      <h1>Set your own password</h1>
      <p>
        Temporary passwords must be changed before you can access the workspace.
        All current sessions will end after this change.
      </p>
      <PasswordChange loginPath={loginPath} />
      <Logout loginPath={loginPath} />
    </main>
  );
}
