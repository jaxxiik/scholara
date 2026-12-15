import type { ReactNode } from 'react';
export function SunriseHero({
  title,
  provider,
  breadcrumb,
  home = false,
  children,
}: {
  title: string;
  provider?: string;
  breadcrumb?: ReactNode;
  home?: boolean;
  children?: ReactNode;
}) {
  return (
    <section
      className={
        'hero-sunrise' + (home ? ' hero-sunrise-home' : ' hero-sunrise-short')
      }
    >
      <div className="container sunrise-content">
        <div className="sunrise-copy">
          {breadcrumb && <nav aria-label="Breadcrumb">{breadcrumb}</nav>}
          <h1>{title}</h1>
          {provider && <p className="sunrise-provider">{provider}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
