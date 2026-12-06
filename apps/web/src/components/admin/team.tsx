'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export type Member = {
  id: string;
  name: string | null;
  email: string;
  role: 'ADMIN' | 'EDITOR';
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  mustChangePassword: boolean;
  lastLoginAt: string | null;
};
export function Team({ members }: { members: Member[] }) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');
  const router = useRouter();
  async function send(path: string, method: string, body: unknown) {
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch('/api/v1/admin/staff' + path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        setMessage(
          r.status === 409
            ? 'An account already uses this email.'
            : 'Unable to save staff changes. Check your entries and access.',
        );
        return false;
      }
      setMessage(
        'Staff changes saved. Existing sessions for updated accounts are invalidated.',
      );
      router.refresh();
      return true;
    } catch {
      setMessage('Service unavailable. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack">
      <form
        className="card stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const target = e.currentTarget;
          const f = new FormData(target);
          if (
            await send('', 'POST', {
              name: f.get('name'),
              email: f.get('email'),
              temporaryPassword: f.get('temporaryPassword'),
              role: 'EDITOR',
            })
          )
            target.reset();
        }}
      >
        <h2>Add Editor</h2>
        <label>
          Name
          <input name="name" minLength={2} maxLength={120} required />
        </label>
        <label>
          Email
          <input name="email" type="email" required autoComplete="off" />
        </label>
        <label>
          Temporary password
          <input
            name="temporaryPassword"
            type="password"
            minLength={12}
            maxLength={256}
            autoComplete="new-password"
            required
          />
        </label>
        <p>
          Role: Editor. Share the temporary password through a trusted channel.
          No invitation email is sent. Staff must change it at first sign-in.
        </p>
        <button disabled={busy}>Add staff member</button>
      </form>
      <p role="status">{message}</p>
      {members.map((member) => (
        <article className="card stack" key={member.id}>
          <div>
            <h2>{member.name ?? member.email}</h2>
            <p>
              {member.email} · {member.role}
            </p>
            <span className={'badge staff-' + member.status.toLowerCase()}>
              {member.status === 'ACTIVE'
                ? 'Active'
                : member.status === 'SUSPENDED'
                  ? 'Suspended'
                  : 'Access revoked'}
            </span>
            {member.mustChangePassword && (
              <span className="badge">Password change required</span>
            )}
            <p>
              Last sign-in:{' '}
              {member.lastLoginAt
                ? new Date(member.lastLoginAt).toLocaleString()
                : 'Not yet'}
            </p>
          </div>
          {member.role === 'EDITOR' && member.status !== 'REVOKED' && (
            <>
              <div className="row">
                <button
                  disabled={busy}
                  className="secondary"
                  onClick={() =>
                    void send('/' + member.id + '/status', 'PUT', {
                      status:
                        member.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                    })
                  }
                >
                  {member.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                </button>
                <button
                  disabled={busy}
                  className="danger"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Revoke this Editor’s access permanently? Their scholarship authorship will be retained.',
                      )
                    )
                      void send('/' + member.id + '/status', 'PUT', {
                        status: 'REVOKED',
                      });
                  }}
                >
                  Revoke access
                </button>
              </div>
              <form
                className="stack"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const target = e.currentTarget;
                  const f = new FormData(target);
                  if (
                    await send('/' + member.id + '/password', 'POST', {
                      temporaryPassword: f.get('temporaryPassword'),
                    })
                  )
                    target.reset();
                }}
              >
                <label>
                  New temporary password
                  <input
                    type="password"
                    name="temporaryPassword"
                    minLength={12}
                    maxLength={256}
                    autoComplete="new-password"
                    required
                  />
                </label>
                <button className="secondary" disabled={busy}>
                  Reset password
                </button>
              </form>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
