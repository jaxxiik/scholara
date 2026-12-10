'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { StaffScholarship } from '@scholara/shared';
import { ScholarshipImage } from '../scholarship-image';
export function Recommendations({
  items,
  detail = false,
}: {
  items: StaffScholarship[];
  detail?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  useEffect(() => {
    const timer = setInterval(() => {
      if (!busy && document.visibilityState === 'visible') router.refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [busy, router]);
  async function action(id: string, approve: boolean) {
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch(
        `/api/v1/admin/recommendations/${id}/${approve ? 'approve' : 'reject'}`,
        { method: 'POST' },
      );
      if (r.status === 409)
        setMessage('Another reviewer already handled this listing.');
      else if (!r.ok) throw Error();
      else
        setMessage(
          approve
            ? 'Approved. Removed from every pending queue.'
            : 'Recommendation archived.',
        );
      if (detail) router.replace('/admin/recommendations');
      router.refresh();
    } catch {
      setMessage('Unable to review. Check your session and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <p role="status">{message}</p>
      {!items.length && (
        <p className="card">
          No AI recommendations awaiting approval. New discoveries will appear
          here for both Admin and staff.
        </p>
      )}
      {items.map((item) => (
        <article className="card stack" key={item.id}>
          <ScholarshipImage item={item} />
          <h2>{item.title}</h2>
          <p>{item.summary}</p>
          <p className="badge">AI recommendation · requires human review</p>
          <div className="row">
            <a
              href={item.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Check official source ↗
            </a>
            {!detail && (
              <Link prefetch={false} href={'/admin/recommendations/' + item.id}>
                Review all eligibility & costs →
              </Link>
            )}
          </div>
          {detail && (
            <>
              <p>
                Check the original source, requirements, costs, image and
                deadline before approval. Unknown facts must remain Not
                specified.
              </p>
              <details open>
                <summary>All extracted fields</summary>
                <dl>
                  {Object.entries(item)
                    .filter(
                      ([key]) =>
                        !['id', 'dedupeKey', 'postedById'].includes(key),
                    )
                    .map(([key, value]) => (
                      <div key={key}>
                        <dt>
                          <strong>{key.replace(/([A-Z])/g, ' $1')}</strong>
                        </dt>
                        <dd
                          style={{
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {value == null
                            ? 'Not specified'
                            : typeof value === 'object'
                              ? JSON.stringify(value, null, 2)
                              : String(value)}
                        </dd>
                      </div>
                    ))}
                </dl>
              </details>
              <label>
                Upload or replace scholarship photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setBusy(true);
                    try {
                      const form = new FormData();
                      form.set('image', file);
                      const r = await fetch('/api/v1/admin/banners', {
                        method: 'POST',
                        body: form,
                      });
                      if (!r.ok) throw Error();
                      const { url } = await r.json();
                      const saved = await fetch(
                        '/api/v1/admin/recommendations/' + item.id + '/banner',
                        {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ bannerImageUrl: url }),
                        },
                      );
                      if (!saved.ok) throw Error();
                      setMessage('Photo saved.');
                      router.refresh();
                    } catch {
                      setMessage(
                        'Photo upload failed. Use JPEG, PNG or WebP under 5 MB.',
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              </label>
            </>
          )}
          <div className="row">
            <button disabled={busy} onClick={() => void action(item.id, true)}>
              Approve recommendation
            </button>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => void action(item.id, false)}
            >
              Reject recommendation
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
