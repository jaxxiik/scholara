import { presentScholarship } from './presentation';
import type { Scholarship, ScholarshipPage } from '@scholara/shared';
export const apiUrl = () => process.env.API_URL ?? 'http://localhost:4000';
export class ApiError extends Error {
  constructor(public status: number) {
    super(`API returned ${status}`);
  }
}
export async function publicApi<T>(path: string): Promise<T> {
  const r = await fetch(`${apiUrl()}/api/v1${path}`, {
    next: { revalidate: 60, tags: ['scholarships'] },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new ApiError(r.status);
  return r.json() as Promise<T>;
}
export const getScholarships = async (query = '') => {
  const data = await publicApi<ScholarshipPage>('/scholarships' + query);
  return { ...data, items: data.items.map(presentScholarship) };
};
export const getScholarship = async (slug: string) =>
  presentScholarship(
    await publicApi<Scholarship>('/scholarships/' + encodeURIComponent(slug)),
  );
