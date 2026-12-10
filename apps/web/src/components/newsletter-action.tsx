'use client';
import { useState } from 'react';
export function NewsletterAction({
  token,
  action,
}: {
  token: string;
  action: 'confirm' | 'unsubscribe';
}) {
  const [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [message, setMessage] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch('/api/v1/newsletter/' + action, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!r.ok)
        throw new Error(
          action === 'confirm' && r.status === 400
            ? 'This link has expired or was already used. You can request another subscription from the footer.'
            : 'This request could not be completed. Please try again shortly.',
        );
      const result = (await r.json()) as { dryRun?: boolean };
      setDone(true);
      setMessage(
        action === 'confirm'
          ? result.dryRun
            ? 'Your subscription is confirmed. Preview mode is active: notifications will appear in the API console and no emails will be sent.'
            : 'Your subscription is confirmed. You will receive new scholarship posts by email.'
          : 'You have been unsubscribed. No further scholarship post emails will be sent.',
      );
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Please try again shortly.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="stack">
      {message && (
        <p className="notice" role={done ? 'status' : 'alert'}>
          {message}
        </p>
      )}
      {!done && (
        <button disabled={busy} aria-busy={busy} type="submit">
          {busy
            ? 'Please wait…'
            : action === 'confirm'
              ? 'Confirm my subscription'
              : 'Unsubscribe me'}
        </button>
      )}
    </form>
  );
}
