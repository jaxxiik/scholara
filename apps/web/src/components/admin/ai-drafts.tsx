'use client';
import { ScholarshipImage } from '../scholarship-image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AiDraftView } from '@scholara/shared';
export function AiDraftList({ items }: { items: AiDraftView[] }) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [router]);
  return (
    <section className="stack">
      <h2>Discovered drafts to complete</h2>
      <p>
        AI discoveries stay private. Review the official source and complete
        required facts before approval. Optional unknown amounts and
        requirements stay Not specified.
      </p>
      <p role="status">{message}</p>
      {items.map((item) => (
        <article className="card stack" key={item.id}>
          <ScholarshipImage
            item={{
              bannerImageUrl: item.bannerImageUrl,
              title: item.title,
              hostCountry: item.draft.hostCountry ?? '',
            }}
          />
          <h3>{item.title}</h3>
          <p>
            AI confidence: {Math.round(item.confidence * 100)}% ·{' '}
            {item.missing.length} facts not specified in the source
          </p>
          <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">
            Read discovery source ↗
          </a>
          <div className="row">
            <Link
              prefetch={false}
              className="button"
              href={'/admin/recommendations/drafts/' + item.id}
            >
              Complete & review
            </Link>
            <button
              className="secondary"
              onClick={async () => {
                const r = await fetch(
                  '/api/v1/admin/ai-drafts/' + item.id + '/reject',
                  { method: 'POST' },
                );
                setMessage(
                  r.ok
                    ? 'Draft rejected.'
                    : r.status === 409
                      ? 'Another reviewer already handled this draft.'
                      : 'Unable to reject draft.',
                );
                router.refresh();
              }}
            >
              Reject draft
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
