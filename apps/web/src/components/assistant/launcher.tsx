'use client';
import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
const Drawer = dynamic(() => import('./drawer'), {
  ssr: false,
  loading: () => (
    <p className="assistant-loading" role="status">
      Opening Scholara AI…
    </p>
  ),
});
export function AssistantLauncher() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={trigger}
        className="assistant-launcher"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true" className="assistant-dot" />
        Ask Scholara AI<span aria-hidden="true">↗</span>
      </button>
      {open && (
        <Drawer
          onClose={() => {
            setOpen(false);
            requestAnimationFrame(() => trigger.current?.focus());
          }}
        />
      )}
    </>
  );
}
