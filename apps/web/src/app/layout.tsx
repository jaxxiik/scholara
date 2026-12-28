import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/social-metadata';
import './globals.css';
const title = 'Scholarships for African & International Students | Scholara';
const description =
  'Scholarships with clear eligibility, transparent costs and direct official links.';
export const metadata: Metadata = {
  metadataBase: new URL(process.env.WEB_URL ?? 'http://localhost:3000'),
  title: {
    default: title,
    template: '%s | Scholara',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/brand/public/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/brand/public/apple-touch-icon.png',
  },
  description,
  ...socialMetadata({ title, description }),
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
