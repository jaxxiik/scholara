import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Scholara',
    short_name: 'Scholara',
    description: 'Scholarship discovery with clear eligibility and costs.',
    start_url: '/',
    display: 'browser',
    background_color: '#F6F7F2',
    theme_color: '#133022',
    icons: [
      {
        src: '/brand/public/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/brand/public/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
