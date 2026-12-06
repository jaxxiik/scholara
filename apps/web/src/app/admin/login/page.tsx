import { LoginForm } from '@/components/admin/login-form';
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ passwordChanged?: string }>;
}) {
  const changed = (await searchParams).passwordChanged === 'true';
  return (
    <main className="card login">
      <p className="brand">scholara✳</p>
      <h1>Welcome back.</h1>
      <p className="muted">Sign in to your publishing workspace.</p>
      {changed && (
        <p role="status">Password changed. Sign in with your new password.</p>
      )}
      <LoginForm />
    </main>
  );
}
