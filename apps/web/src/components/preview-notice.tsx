'use client';
import { useEffect, useState } from 'react';
export function PreviewNotice() {
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    try {
      setDismissed(
        sessionStorage.getItem('scholara-preview-dismissed') === 'true',
      );
    } catch {
      /* Notice remains available. */
    }
  }, []);
  if (dismissed) return null;
  return (
    <aside className="preview-notice" aria-label="Preview Mode">
      <span>
        <strong>Preview Mode</strong> · Sample listings demonstrate the
        experience. They are fictional and not open for applications.
      </span>
      <button
        type="button"
        aria-label="Dismiss Preview Mode notice"
        onClick={() => {
          setDismissed(true);
          try {
            sessionStorage.setItem('scholara-preview-dismissed', 'true');
          } catch {
            /* Session-only dismissal. */
          }
        }}
      >
        ×
      </button>
    </aside>
  );
}
