'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
const SubscribeDialog = dynamic(() => import('./newsletter-dialog'), {
  ssr: false,
});
const timingKey = 'scholara-newsletter-time';
const dismissalKey = 'scholara-newsletter-until';
export function NewsletterPrompt() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let elapsed = 0,
      started = Date.now(),
      timer: ReturnType<typeof setTimeout> | undefined;
    try {
      elapsed = Number(sessionStorage.getItem(timingKey)) || 0;
    } catch {
      /* Storage is optional. */
    }
    function persist() {
      if (document.visibilityState === 'visible')
        elapsed += Date.now() - started;
      started = Date.now();
      try {
        sessionStorage.setItem(timingKey, String(elapsed));
      } catch {
        /* Optional. */
      }
    }
    function schedule() {
      clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;
      started = Date.now();
      timer = setTimeout(
        () => {
          persist();
          try {
            if (Number(localStorage.getItem(dismissalKey)) > Date.now()) return;
          } catch {
            /* Optional. */
          }
          // Do not interrupt an existing modal (assistant or cookie settings).
          if (document.querySelector('dialog[open]')) return;
          setOpen(true);
        },
        Math.max(0, 60000 - elapsed),
      );
    }
    function visibility() {
      if (document.visibilityState === 'hidden') {
        elapsed += Date.now() - started;
        try {
          sessionStorage.setItem(timingKey, String(elapsed));
        } catch {
          /* Optional. */
        }
      }
      schedule();
    }
    const manual = () => setOpen(true);
    const afterDialog = () => schedule();
    schedule();
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('close', afterDialog, true);
    window.addEventListener('scholara:open-newsletter', manual);
    window.addEventListener('pagehide', persist);
    return () => {
      persist();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('close', afterDialog, true);
      window.removeEventListener('scholara:open-newsletter', manual);
      window.removeEventListener('pagehide', persist);
    };
  }, []);
  return open ? (
    <SubscribeDialog
      onClose={() => {
        try {
          localStorage.setItem(dismissalKey, String(Date.now() + 7 * 86400000));
        } catch {
          /* Optional. */
        }
        setOpen(false);
      }}
    />
  ) : null;
}
