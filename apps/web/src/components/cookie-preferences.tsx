'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { readConsent, saveConsent } from '@/lib/consent';
export function CookiePreferences() {
  const [show, setShow] = useState(false),
    [analytics, setAnalytics] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const existing = readConsent();
    setShow(!existing);
    setAnalytics(existing?.analytics ?? false);
    const open = () => {
      setAnalytics(readConsent()?.analytics ?? false);
      dialog.current?.showModal();
    };
    window.addEventListener('scholara:open-cookies', open);
    return () => window.removeEventListener('scholara:open-cookies', open);
  }, []);
  function choose(allowed: boolean) {
    setAnalytics(allowed);
    saveConsent(allowed);
    setShow(false);
    dialog.current?.close();
  }
  return (
    <>
      {show && (
        <aside className="cookie-card" aria-label="Cookie consent">
          <span className="eyebrow">Your privacy, your choice</span>
          <h2>A little context. Your consent.</h2>
          <p>
            Essential staff cookies and browser storage keep sign-in, your
            checklist and preferences working. Optional anonymous activity
            counts help us improve Scholara.
          </p>
          <div className="cookie-actions">
            <button onClick={() => choose(true)}>Accept All</button>
            <button className="secondary" onClick={() => choose(false)}>
              Essential Only
            </button>
          </div>
          <Link href="/privacy">Privacy Policy</Link>
        </aside>
      )}
      <dialog
        ref={dialog}
        className="cookie-dialog"
        aria-labelledby="cookie-title"
      >
        <form method="dialog">
          <button
            className="dialog-close secondary"
            aria-label="Close cookie preferences"
          >
            ×
          </button>
        </form>
        <p className="eyebrow">Privacy controls</p>
        <h2 id="cookie-title">Cookie preferences</h2>
        <p>
          Essential storage supports staff sign-in, document checklists and your
          saved privacy choice. It is always enabled.
        </p>
        <label className="consent-option">
          <input type="checkbox" checked disabled /> Essential storage
        </label>
        <label className="consent-option">
          <input
            type="checkbox"
            checked={analytics}
            onChange={(e) => setAnalytics(e.target.checked)}
          />{' '}
          Optional anonymous activity counts
        </label>
        <p>
          With your permission, we count scholarship views and official-link
          clicks. We do not store your IP or a user identifier in those events.
        </p>
        <div className="cookie-actions">
          <button onClick={() => choose(analytics)}>Save preferences</button>
          <button className="secondary" onClick={() => choose(false)}>
            Essential Only
          </button>
        </div>
        <Link href="/privacy">Read our Privacy Policy</Link>
      </dialog>
    </>
  );
}
