'use client';
import { useRouter } from 'next/navigation';
export function Logout({
  loginPath = '/admin/login',
}: {
  loginPath?: '/admin/login' | '/staff/login';
}) {
  const router = useRouter();
  return (
    <button
      className="secondary"
      onClick={async () => {
        const r = await fetch('/api/v1/admin/auth/logout', { method: 'POST' });
        if (r.ok) {
          router.push(loginPath);
          router.refresh();
        }
      }}
    >
      Sign out
    </button>
  );
}
