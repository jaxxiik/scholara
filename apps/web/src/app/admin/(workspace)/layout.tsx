import { BrandLogo } from '@/components/brand-logo';
import Link from 'next/link';
import { requireSession } from '@/lib/admin';
import { Logout } from '@/components/admin/logout';
export default async function Workspace({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireSession();
  return (
    <div className="admin">
      <aside className="sidebar">
        <Link prefetch={false} href="/admin" className="brand">
          <BrandLogo />
        </Link>
        <p>Publishing workspace</p>
        <nav aria-label="Administration">
          {[
            ...(admin.role === 'ADMIN'
              ? [
                  ['/admin', 'Overview'],
                  ['/admin/scholarships', 'Scholarships'],
                  ['/admin/moderation', 'Moderation'],
                  ['/admin/team', 'Team & Staff'],
                  ['/admin/ingestion', 'Ingestion'],
                  ['/admin/settings', 'Site Settings'],
                  ['/admin/faqs', 'FAQs'],
                  ['/admin/inquiries', 'Inquiries'],
                  ['/admin/analytics', 'Analytics'],
                ]
              : [
                  ['/admin/scholarships/new', 'Post New Scholarship'],
                  ['/admin/scholarships', 'My Draft Submissions'],
                ]),
            ['/admin/recommendations', 'AI Recommendations'],
            ['/admin/password', 'Change Password'],
            ['/', 'View site ↗'],
          ].map(([url, label]) => (
            <Link prefetch={false} href={url} key={url}>
              {label}
            </Link>
          ))}
        </nav>
        <p>
          {admin.name ?? admin.email}
          <br />
          <span className="badge">{admin.role}</span>
        </p>
        <Logout
          loginPath={admin.role === 'EDITOR' ? '/staff/login' : '/admin/login'}
        />
      </aside>
      <main>{children}</main>
    </div>
  );
}
