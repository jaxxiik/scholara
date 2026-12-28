import Link from 'next/link';
import {
  countryName,
  countrySlug,
  degreeOptions,
  type SitemapData,
} from '@scholara/shared';
import { publicApi } from '@/lib/api';
/** Collections with open, genuine listings; empty ones return 404. */
async function openCollections() {
  const data = await publicApi<SitemapData>('/sitemap-data').catch(() => null);
  return {
    africa: data?.africa
      ? [{ href: '/scholarships/africa', label: 'For African students' }]
      : [],
    degrees: degreeOptions
      .filter((d) => data?.degrees.includes(d.value))
      .map((d) => ({
        href: '/scholarships/degree/' + d.slug,
        label: d.label + ' scholarships',
      })),
    countries: (data?.countries ?? [])
      .map((code) => ({
        href: '/scholarships/country/' + countrySlug(code),
        label: 'Scholarships in ' + countryName(code),
      }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  };
}
export async function BrowseCollections() {
  const { africa, degrees, countries } = await openCollections();
  const links = [...africa, ...degrees, ...countries];
  if (!links.length) return null;
  return (
    <nav className="browse-collections" aria-labelledby="browse-collections">
      <h2 id="browse-collections">Browse scholarships by collection</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link prefetch={false} href={link.href}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
export async function FooterCollections() {
  const { africa, degrees, countries } = await openCollections();
  return [...africa, ...degrees.slice(0, 3), ...countries.slice(0, 3)].map(
    (link) => (
      <Link prefetch={false} key={link.href} href={link.href}>
        {link.label}
      </Link>
    ),
  );
}
