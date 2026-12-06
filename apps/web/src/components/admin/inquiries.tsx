'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export type Inquiry = {
  id: string;
  name: string;
  email: string;
  message: string;
  resolved: boolean;
  createdAt: string;
};
export function Inquiries({ items }: { items: Inquiry[] }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const router = useRouter();
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      {!items.length && <p>No inquiries yet.</p>}
      {items.map((item) => (
        <article className="card" key={item.id}>
          <h2>{item.name}</h2>
          <p>
            {item.email} · {new Date(item.createdAt).toLocaleString()}
          </p>
          <span className="badge">
            {item.resolved ? 'Resolved' : 'New inquiry'}
          </span>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {item.message}
          </p>
          <button
            className="secondary"
            disabled={!!busy}
            onClick={async () => {
              setBusy(item.id);
              setError('');
              try {
                const r = await fetch('/api/v1/admin/inquiries/' + item.id, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ resolved: !item.resolved }),
                });
                if (!r.ok) throw new Error();
                router.refresh();
              } catch {
                setError('Unable to update inquiry.');
              } finally {
                setBusy('');
              }
            }}
          >
            {item.resolved ? 'Mark unresolved' : 'Mark resolved'}
          </button>
        </article>
      ))}
    </div>
  );
}
