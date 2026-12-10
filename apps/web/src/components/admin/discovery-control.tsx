'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export type DiscoveryStatus = {
  enabledSources: number;
  pending: number;
  lastRun: {
    startedAt: string;
    finishedAt: string | null;
    fetched: number;
    extracted: number;
    failed: number;
  } | null;
  provider: string;
  model: string;
  configured: boolean;
  reviewRequired: boolean;
};
export function DiscoveryControl({ status }: { status: DiscoveryStatus }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const router = useRouter();
  return (
    <section className="card stack">
      <h2>AI discovery status</h2>
      <p>
        {status.provider} / {status.model} ·{' '}
        {status.configured ? 'API key configured' : 'API key missing'}
      </p>
      <p>
        {status.enabledSources} enabled sources · {status.pending} pending
        recommendations · Human approval required
      </p>
      <p>
        {status.lastRun
          ? 'Last scan: ' +
            new Date(status.lastRun.startedAt).toLocaleString('en-GB') +
            ' · ' +
            status.lastRun.extracted +
            ' extracted · ' +
            status.lastRun.failed +
            ' failed'
          : 'No discovery scan has run yet.'}
      </p>
      <p>
        Run a scan now after enabling your sources. For unattended scans,
        configure the existing GitHub Actions workflow with a publicly reachable
        API URL; leaving a local browser open does not schedule scans.
      </p>
      <button
        disabled={busy || !status.enabledSources || !status.configured}
        onClick={async () => {
          setBusy(true);
          setMessage('Scanning sources. This can take up to two minutes.');
          try {
            const r = await fetch('/api/v1/admin/ingestion/run', {
              method: 'POST',
              signal: AbortSignal.timeout(140000),
            });
            if (!r.ok) {
              setMessage(
                r.status === 409
                  ? 'A scan is already running.'
                  : r.status === 429
                    ? 'Please wait a minute before starting another scan.'
                    : 'Scan could not run. Check API configuration and source access.',
              );
              return;
            }
            const data = await r.json();
            setMessage(
              `Scan finished: ${data.extracted} recommendations, ${data.duplicates} duplicates, ${data.failed} failed. Review the run history for details.`,
            );
            router.refresh();
          } catch {
            setMessage(
              'Scan connection ended. Check run history before retrying.',
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Scanning…' : 'Run discovery now'}
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
