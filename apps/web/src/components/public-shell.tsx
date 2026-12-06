import { AssistantLauncher } from './assistant/launcher';
import Link from 'next/link';
import { Suspense } from 'react';
import { CookiePreferences } from './cookie-preferences';
import { PublicExperience } from './public-experience';
function SocialIcon({
  name,
}: {
  name: 'Facebook' | 'Instagram' | 'X' | 'WhatsApp';
}) {
  const paths = {
    Facebook:
      'M14 8h3V4h-3c-4 0-5 2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-1 0-1 1-1Z',
    Instagram:
      'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5-2h1v1h-1Z',
    X: 'M4 3h5l4 6 5-6h3l-7 9 7 9h-5l-5-7-5 7H3l7-9L4 3Z',
    WhatsApp:
      'M12 3a9 9 0 0 0-8 13l-1 5 5-1a9 9 0 1 0 4-17Zm-4 5c1-1 2 1 2 2l-1 1c1 2 2 3 4 3l1-1c1 0 3 1 2 2-1 3-7 0-8-3-1-2-1-3 0-4Z',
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
export function PublicHeader() {
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="nav">
          <Link
            prefetch={false}
            className="brand"
            href="/"
            aria-label="Scholara home"
          >
            scholara<span>*</span>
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
                ['/admin', 'Staff Portal'],
              ].map(([url, label]) => (
                <Link key={url} href={url}>
                  {label}
                </Link>
              ))}
            </nav>
          </details>
          <Link prefetch={false} className="staff-link" href="/admin">
            Staff Portal <span aria-hidden="true">↗</span>
          </Link>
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
              scholara<span>*</span>
            </Link>
            <p>
              A clearer path to your next chapter. Scholarship information with
              the facts—and the real costs—in view.
            </p>
            <div className="social-links">
              {(['Facebook', 'Instagram', 'X', 'WhatsApp'] as const).map(
                (name) => (
                  <a
                    key={name}
                    aria-label={
                      name +
                      (name === 'WhatsApp' ? ' support' : ' (link coming soon)')
                    }
                    href={
                      name === 'WhatsApp' ? 'https://wa.me/905078145939' : '#'
                    }
                    {...(name === 'WhatsApp'
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                  >
                    <SocialIcon name={name} />
                  </a>
                ),
              )}
            </div>
          </div>
          <nav aria-label="Explore">
            <h2>Explore</h2>
            <Link href="/scholarships">Find Scholarships</Link>
            <Link href="/scholarships?eligibilityScope=WORLDWIDE">
              Open Worldwide
            </Link>
            <Link href="/about">About Us</Link>
            <Link href="/how-we-verify">How We Verify</Link>
            <Link href="/contact">Contact</Link>
          </nav>
          <nav aria-label="Support and legal">
            <h2>Support &amp; Legal</h2>
            <Link href="/faq">FAQs</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <a href="/privacy#cookie-preferences" data-cookie-preferences>
              Cookie Preferences
            </a>
            <Link href="/admin">Staff Portal</Link>
          </nav>
          <div>
            <h2>A little guidance?</h2>
            <p>Get in touch with the Scholara team.</p>
            <a
              className="whatsapp-link"
              href="https://wa.me/905078145939"
              target="_blank"
              rel="noopener noreferrer"
            >
              +90 507 814 5939 ↗
            </a>
            <p className="footer-trust">
              <span aria-hidden="true">✓</span> Official sources. Transparent
              costs. Always check the provider’s current requirements.
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getUTCFullYear()} Scholara</span>
          <span>Big ambitions. Clear opportunities.</span>
          <a href="#main-content">Back to top ↑</a>
        </div>
      </footer>
      <CookiePreferences />
      <AssistantLauncher />
      <Suspense fallback={null}>
        <PublicExperience />
      </Suspense>
    </>
  );
}
