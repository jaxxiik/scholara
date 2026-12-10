import { BrandLogo } from '@/components/brand-logo';
import { loginError } from '@/lib/login-errors';
import { LoginForm } from '@/components/admin/login-form';
export default async function Login({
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
      <h1>Welcome back.</h1>
      <p className="muted">Sign in to your publishing workspace.</p>
      {changed && (
        <p role="status">Password changed. Sign in with your new password.</p>
      )}
      <LoginForm initialError={loginError(params.error)} />
    </main>
  );
}
