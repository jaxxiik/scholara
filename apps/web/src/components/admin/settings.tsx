'use client';
import { useState } from 'react';
export function Settings({ initial }: { initial: boolean }) {
  void initial;
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await fetch('/api/v1/admin/settings', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ autoPublish: false }),
          });
          setMessage(
            r.ok
              ? 'Settings saved.'
              : 'Unable to save. Administrator access is required.',
          );
        } catch {
          setMessage('Service unavailable');
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        <span>
          <input type="checkbox" disabled checked={false} /> Automatically
          publish AI pipeline items
        </span>
      </label>
      <p className="muted">
        AI recommendations always wait for human review. Admin or staff may
        approve an AI recommendation; only Admin may approve manually posted
        staff drafts. This setting cannot bypass review.
      </p>
      <button disabled={busy}>Save settings</button>
      <p role="status">{message}</p>
    </form>
  );
}
