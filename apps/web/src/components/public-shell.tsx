import { NewsletterPrompt } from './newsletter-prompt';
import { NewsletterLink } from './newsletter-link';
import { BrandLogo } from './brand-logo';
import { footerCopy } from '@/content/site-copy';
import { AssistantLauncher } from './assistant/launcher';
import { FooterCollections } from './collection-links';
import Link from 'next/link';
import { Suspense } from 'react';
import { CookiePreferences } from './cookie-preferences';
import { PublicExperience } from './public-experience';
function SocialIcon({ name }: { name: 'Facebook' | 'Instagram' | 'X' }) {
  const paths = {
    Facebook:
      'M14 8h3V4h-3c-4 0-5 2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-1 0-1 1-1Z',
    Instagram:
      'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5-2h1v1h-1Z',
    X: 'M4 3h5l4 6 5-6h3l-7 9 7 9h-5l-5-7-5 7H3l7-9L4 3Z',
  };
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path fillRule="evenodd" d={paths[name]} />
    </svg>
  );
}
export function PublicHeader({ sunrise = false }: { sunrise?: boolean }) {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header
        className={sunrise ? 'site-header sunrise-header' : 'site-header'}
      >
        <div className="nav">
          <Link
            prefetch={false}
            className="brand"
            href="/"
            aria-label="Scholara home"
          >
            <BrandLogo dark={sunrise} />
          </Link>
          <nav className="desktop-nav" aria-label="Main">
            <Link prefetch={false} href="/scholarships">
              Find Scholarships
            </Link>
            <Link prefetch={false} href="/how-we-verify">
              How We Verify
            </Link>
            <Link prefetch={false} href="/about">
              About
            </Link>
            <Link prefetch={false} href="/contact">
              Contact
            </Link>
          </nav>
          <details className="mobile-menu">
            <summary>
              Menu <span aria-hidden="true">☰</span>
            </summary>
            <nav aria-label="Mobile navigation">
              {[
                ['/scholarships', 'Find Scholarships'],
                ['/how-we-verify', 'How We Verify'],
                ['/about', 'About'],
                ['/contact', 'Contact'],
              ].map(([url, label]) => (
                <Link key={url} href={url}>
                  {label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}
export function PublicFooter() {
  return (
    <>
      <aside className="ad-reservation" aria-hidden="true" />
      <footer className="editorial-footer">
        <div className="footer-grid">
          <div>
            <Link prefetch={false} className="brand" href="/">
              <BrandLogo dark />
            </Link>
            <p>{footerCopy.mission}</p>
            <div className="social-links">
              {(['Facebook', 'Instagram', 'X'] as const).map((name) => (
                <a
                  key={name}
                  aria-label={name + ' (link coming soon)'}
                  href="#"
                >
                  <SocialIcon name={name} />
                </a>
              ))}
            </div>
          </div>
          <nav aria-label="Explore">
            <h2>{footerCopy.exploreHeading}</h2>
            <Link href="/scholarships">Find Scholarships</Link>
            <Link href="/scholarships?eligibilityScope=WORLDWIDE">
              Open Worldwide
            </Link>
            <Suspense fallback={null}>
              <FooterCollections />
            </Suspense>
            <Link href="/about">About Us</Link>
            <Link href="/how-we-verify">How We Verify</Link>
            <Link href="/contact">Contact</Link>
          </nav>
          <nav aria-label="Support and legal">
            <h2>{footerCopy.legalHeading}</h2>
            <Link href="/faq">FAQs</Link>
            <NewsletterLink />
            <Link href="/privacy">Privacy Policy</Link>
            <a href="/privacy#cookie-preferences" data-cookie-preferences>
              Cookie Preferences
            </a>
          </nav>
          <div>
            <h2>{footerCopy.helpHeading}</h2>
            <p>{footerCopy.helpText}</p>
            <Link className="whatsapp-link" href="/contact">
              {footerCopy.contactLabel}
            </Link>
            <p className="footer-trust">
              <span aria-hidden="true">✓</span> {footerCopy.trustNote}
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getUTCFullYear()} Scholara</span>
          <span>{footerCopy.tagline}</span>
          <a href="#main-content">{footerCopy.backToTop}</a>
        </div>
      </footer>
      <CookiePreferences />
      <AssistantLauncher />
      <NewsletterPrompt />
      <Suspense fallback={null}>
        <PublicExperience />
      </Suspense>
    </>
  );
}
