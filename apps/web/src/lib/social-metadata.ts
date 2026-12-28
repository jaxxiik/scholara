import type { Metadata } from 'next';
const defaultImage = {
  url: '/brand/og-image.png',
  width: 1200,
  height: 630,
  alt: 'Scholara — Scholarships you can trust',
};
/**
 * Next.js replaces nested metadata per page instead of merging it with the
 * layout, so every page must include the share image itself.
 */
export function socialMetadata({
  title,
  description,
  url,
  type = 'website',
  image,
}: {
  title: string;
  description: string;
  url?: string;
  type?: 'website' | 'article';
  image?: { url: string; alt: string } | null;
}): Pick<Metadata, 'openGraph' | 'twitter'> {
  const images = [image ?? defaultImage];
  return {
    openGraph: { type, siteName: 'Scholara', title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
