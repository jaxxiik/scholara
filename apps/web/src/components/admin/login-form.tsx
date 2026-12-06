'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
const invalid =
  'Invalid email or password. Please check your credentials and try again.';
export function LoginForm() {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [visible, setVisible] = useState(false),
    [invalidFields, setInvalidFields] = useState(false);
  const alert = useRef<HTMLParagraphElement>(null);
  const router = useRouter();
  return (
    <form
      className="stack staff-login-form"
      aria-busy={busy}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError('');
        setInvalidFields(false);
        const form = new FormData(e.currentTarget);
        try {
          const r = await fetch('/api/v1/admin/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.fromEntries(form)),
            signal: AbortSignal.timeout(15000),
          });
          if (!r.ok) {
            setInvalidFields([400, 401].includes(r.status));
            setError(
              r.status === 401 || r.status === 400
                ? invalid
                : r.status === 429
                  ? 'Too many sign-in attempts. Please wait before trying again.'
                  : 'Sign-in is temporarily unavailable. Please try again.',
            );
            requestAnimationFrame(() => alert.current?.focus());
            return;
          }
          const data = await r.json();
          router.replace(
            data.admin?.mustChangePassword
              ? '/admin/password'
              : data.admin?.role === 'EDITOR'
                ? '/admin/scholarships'
                : '/admin',
          );
          router.refresh();
        } catch {
          setError(
            'Unable to connect. Please check your connection and try again.',
          );
          requestAnimationFrame(() => alert.current?.focus());
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="staff-email">Email</label>
      <input
        id="staff-email"
        name="email"
        type="email"
        autoComplete="username"
        required
        aria-invalid={invalidFields}
        aria-describedby={error ? 'staff-login-error' : undefined}
      />
      <label htmlFor="staff-password">Password</label>
      <div className="password-control">
        <input
          id="staff-password"
          name="password"
          type={visible ? 'text' : 'password'}
          autoComplete="current-password"
          required
          maxLength={256}
          aria-invalid={invalidFields}
          aria-describedby={error ? 'staff-login-error' : undefined}
        />
        <button
          className="password-toggle"
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {error && (
        <p
          ref={alert}
          id="staff-login-error"
          className="login-error"
          role="alert"
          tabIndex={-1}
        >
          {error}
        </p>
      )}
      <button disabled={busy}>
        {busy && <span className="loading-spinner" aria-hidden="true" />}
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
