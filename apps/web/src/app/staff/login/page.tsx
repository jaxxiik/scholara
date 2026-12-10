import { BrandLogo } from '@/components/brand-logo';
import { loginError } from '@/lib/login-errors';
import { LoginForm } from '@/components/admin/login-form';
export const metadata = {
  title: 'Staff sign in',
  robots: { index: false, follow: false },
};
export default async function StaffLogin({
  searchParams,
}: {
  searchParams: Promise<{ passwordChanged?: string; error?: string }>;
}) {
  const params = await searchParams;
  const changed = params.passwordChanged === 'true';
  return (
    <main className="card login">
      <p className="brand">
        <BrandLogo />
      </p>
      <h1>Staff sign in</h1>
      <p className="muted">
        Use the temporary password your administrator provided. At first
        sign-in, you’ll set your own private password before entering the
        workspace.
      </p>
      {changed && (
        <p role="status">Password changed. Sign in with your new password.</p>
      )}
      <LoginForm initialError={loginError(params.error)} portal="staff" />
    </main>
  );
}
