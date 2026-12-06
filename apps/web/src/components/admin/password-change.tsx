'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export function PasswordChange({
  loginPath = '/admin/login',
}: {
  loginPath?: '/admin/login' | '/staff/login';
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const router = useRouter();
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        const f = new FormData(e.currentTarget);
        try {
          const r = await fetch('/api/v1/admin/auth/password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.fromEntries(f)),
          });
          if (!r.ok) {
            setError(
              'Unable to change password. Check your current password and use a different new password of at least 12 characters.',
            );
            return;
          }
          router.replace(loginPath + '?passwordChanged=true');
          router.refresh();
        } catch {
          setError('Service unavailable. Please try again.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Current password
        <input
          type="password"
          name="currentPassword"
          autoComplete="current-password"
          required
        />
      </label>
      <label>
        New password
        <input
          type="password"
          name="newPassword"
          autoComplete="new-password"
          minLength={12}
          maxLength={256}
          required
        />
      </label>
      {error && (
        <p role="alert" className="login-error">
          {error}
        </p>
      )}
      <button disabled={busy}>
        {busy ? 'Saving…' : 'Change password and sign in again'}
      </button>
    </form>
  );
}
