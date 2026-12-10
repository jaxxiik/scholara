'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
export default function NewsletterDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [success, setSuccess] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/v1/newsletter/subscribe', {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          consent: form.has('consent'),
        }),
      });
      if (response.status === 429)
        throw new Error('Too many requests. Please try again in 15 minutes.');
      if (!response.ok)
        throw new Error(
          'We could not save your subscription. Please try again shortly.',
        );
      const result = (await response.json()) as { dryRun?: boolean };
      setSuccess(true);
      setMessage(
        result.dryRun
          ? 'Preview mode: no email was sent. Open the confirmation link printed in the API console to test your subscription.'
          : 'If confirmation is needed, a link will arrive by email. Please confirm to start receiving scholarship posts.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Subscription unavailable. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="cookie-dialog newsletter-dialog"
      aria-labelledby="newsletter-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <button
        type="button"
        className="secondary dialog-close"
        aria-label="Close subscription window"
        onClick={onClose}
      >
        ×
      </button>
      <p className="eyebrow">Your next opportunity, in your inbox</p>
      <h2 id="newsletter-title">Stay a step closer.</h2>
      <p>
        Receive an email when a new scholarship is published. No account needed.
        Unsubscribe at any time.
      </p>
      {message && (
        <p role={success ? 'status' : 'alert'} className="notice">
          {message}
        </p>
      )}
      {!success && (
        <form className="stack" onSubmit={submit}>
          <label>
            Full name
            <input
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={120}
            />
          </label>
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <label>
            <span>
              <input name="consent" type="checkbox" required /> I want
              scholarship post emails and agree to the{' '}
              <Link href="/privacy">Privacy Policy</Link>.
            </span>
          </label>
          <button disabled={busy} type="submit" aria-busy={busy}>
            {busy ? 'Saving…' : 'Subscribe to scholarship posts'}
          </button>
          <small className="muted">
            We will ask you to confirm your email before sending updates.
          </small>
        </form>
      )}
      <button type="button" className="secondary" onClick={onClose}>
        {success ? 'Close' : 'Maybe later'}
      </button>
    </dialog>
  );
}
