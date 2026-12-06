import Link from 'next/link';
import { countryName } from '@scholara/shared';
import { adminApi, requireSession } from '@/lib/admin';
import type { ScholarshipPage, StaffScholarship } from '@scholara/shared';
export default async function Scholarships({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const staff = await requireSession();
  const editor = staff.role === 'EDITOR';
  const p = await searchParams;
  const q = new URLSearchParams();
  if (p.status) q.set('status', p.status);
  if (p.page) q.set('page', p.page);
  const data = await adminApi<
    Omit<ScholarshipPage, 'items'> & { items: StaffScholarship[] }
  >('/scholarships?' + q);
  return (
    <div className="stack">
      <div className="row">
        <h1>{editor ? 'My draft submissions' : 'Scholarships'}</h1>
        <Link
          prefetch={false}
          className="button"
          href="/admin/scholarships/new"
        >
          + Add new
        </Link>
      </div>
      <form className="search">
        <label>
          Status
          <select name="status" defaultValue={p.status ?? ''}>
            <option value="">All statuses</option>
            {(editor
              ? ['DRAFT', 'PENDING_REVIEW']
              : ['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'ARCHIVED']
            ).map((s) => (
              <option key={s} value={s}>
                {s === 'PENDING_REVIEW' ? 'Pending Admin Verification' : s}
              </option>
            ))}
          </select>
        </label>
        <button>Filter</button>
      </form>
      <p>{data.total} listings</p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Status</th>
              <th>Country</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link prefetch={false} href={'/admin/scholarships/' + s.id}>
                    {s.title}
                  </Link>
                  {s.isSample && <p className="badge sample">Preview</p>}
                  <p className="muted">
                    Posted by:{' '}
                    {s.postedByName ??
                      (s.source === 'AI_PIPELINE'
                        ? 'Automated pipeline'
                        : 'Not specified')}
                  </p>
                </td>
                <td>
                  {s.status === 'PENDING_REVIEW'
                    ? 'Pending Admin Verification'
                    : s.status}
                </td>
                <td>{countryName(s.hostCountry)}</td>
                <td>{new Date(s.updatedAt).toLocaleDateString('en-GB')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.total > data.page * data.limit && (
        <Link
          prefetch={false}
          href={
            '?' +
            new URLSearchParams({
              ...Object.fromEntries(q),
              page: String(data.page + 1),
            })
          }
        >
          Next page →
        </Link>
      )}
    </div>
  );
}
