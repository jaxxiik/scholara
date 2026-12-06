'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { FaqEntry } from '@scholara/shared';
export function FaqManager({ items }: { items: FaqEntry[] }) {
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  async function send(id: string, method: string, body?: unknown) {
    setBusy(true);
    try {
      const r = await fetch('/api/v1/admin/faqs' + (id ? '/' + id : ''), {
        method,
        headers: { 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!r.ok) throw new Error();
      setMessage('FAQ saved.');
      router.refresh();
      return true;
    } catch {
      setMessage(
        'Unable to save FAQ. Check question, answer and administrator access.',
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <p role="status">{message}</p>
      {[null, ...items].map((item) => (
        <form
          key={item?.id ?? 'new'}
          className="card stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const target = e.currentTarget;
            const f = new FormData(target);
            if (
              await send(item?.id ?? '', item ? 'PUT' : 'POST', {
                question: f.get('question'),
                answer: f.get('answer'),
                position: Number(f.get('position')),
                published: f.has('published'),
              })
            )
              if (!item) target.reset();
          }}
        >
          <h2>{item ? 'Edit FAQ' : 'Add FAQ'}</h2>
          <label>
            Question
            <input
              name="question"
              defaultValue={item?.question}
              minLength={5}
              maxLength={250}
              required
            />
          </label>
          <label>
            Answer
            <textarea
              name="answer"
              defaultValue={item?.answer}
              minLength={10}
              maxLength={6000}
              rows={4}
              required
            />
          </label>
          <label>
            Sort position
            <input
              type="number"
              name="position"
              defaultValue={item?.position ?? 0}
              min={0}
              max={10000}
              required
            />
          </label>
          <label>
            <span>
              <input
                type="checkbox"
                name="published"
                defaultChecked={item?.published ?? false}
              />{' '}
              Published
            </span>
          </label>
          <div className="row">
            <button disabled={busy}>{item ? 'Save FAQ' : 'Add FAQ'}</button>
            {item && (
              <button
                type="button"
                className="danger"
                disabled={busy}
                onClick={() => {
                  if (window.confirm('Delete this FAQ?'))
                    void send(item.id, 'DELETE');
                }}
              >
                Delete FAQ
              </button>
            )}
          </div>
        </form>
      ))}
    </div>
  );
}
