import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.WEB_URL ?? 'http://localhost:3000'),
  title: {
    default: 'Scholara — Funding your next chapter',
    template: '%s | Scholara',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/brand/public/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/brand/public/apple-touch-icon.png',
  },
  openGraph: {
    images: [
      {
        url: '/brand/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Scholara — scholarship discovery',
      },
    ],
  },
  twitter: { card: 'summary_large_image', images: ['/brand/og-image.png'] },
  description:
    'Scholarships as structured data. Clear eligibility, transparent costs, direct official links.',
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
