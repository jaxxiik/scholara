'use client';
import { useState } from 'react';
import Link from 'next/link';
export function ContactForm() {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [failed, setFailed] = useState(false);
  return (
    <form
      className="card stack"
      onSubmit={async (e) => {
        e.preventDefault();
        const target = e.currentTarget;
        const f = new FormData(target);
        setBusy(true);
        setMessage('');
        setFailed(false);
        try {
          const r = await fetch('/api/v1/inquiries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: f.get('name'),
              email: f.get('email'),
              message: f.get('message'),
            }),
          });
          if (!r.ok) {
            setFailed(true);
            setMessage(
              r.status === 429
                ? 'Too many messages. Please try again later.'
                : 'Unable to send. Please check your details and try again.',
            );
            return;
          }
          setMessage('Your message has been received by the Scholara team.');
          target.reset();
        } catch {
          setFailed(true);
          setMessage('Unable to send. Please check your connection.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Send an inquiry</h2>
      <label>
        Your name
        <input
          name="name"
          autoComplete="name"
          minLength={2}
          maxLength={120}
          required
        />
      </label>
      <label>
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      </label>
      <label>
        Your message
        <textarea
          name="message"
          minLength={10}
          maxLength={4000}
          rows={5}
          required
        />
      </label>
      <p>
        Do not include passwords, identity documents or payment information.
        Your contact details and message will be stored for the team to review.
        Read our <Link href="/privacy">Privacy Policy</Link>.
      </p>
      <button disabled={busy}>{busy ? 'Sending…' : 'Send inquiry'}</button>
      {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
    </form>
  );
}
