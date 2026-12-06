'use client';
import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
export function PublicExperience() {
  const pathname = usePathname(),
    query = useSearchParams().toString();
  useEffect(() => {
    if (window.matchMedia('(max-width:800px)').matches) {
      const drawer =
        document.querySelector<HTMLDetailsElement>('.filter-drawer');
      if (drawer) drawer.open = false;
    }
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const header = document.querySelector('.site-header');
    const scrolled = () =>
      header?.classList.toggle('is-scrolled', window.scrollY > 8);
    scrolled();
    window.addEventListener('scroll', scrolled, { passive: true });
    const observers: IntersectionObserver[] = [];
    if ('IntersectionObserver' in window) {
      const directory = document.querySelector('#opportunities');
      if (directory) {
        const dock = new IntersectionObserver(
          (entries) => {
            document.body.classList.toggle(
              'directory-in-view',
              entries[0].isIntersecting,
            );
          },
          { threshold: 0.01, rootMargin: '-80px 0px 0px' },
        );
        dock.observe(directory);
        observers.push(dock);
      }
      if (!reduced) {
        document.body.classList.add('motion-ready');
        const reveal = new IntersectionObserver(
          (entries) => {
            for (const e of entries)
              if (e.isIntersecting) {
                e.target.classList.add('is-visible');
                reveal.unobserve(e.target);
              }
          },
          { threshold: 0.06 },
        );
        document
          .querySelectorAll('[data-reveal]')
          .forEach((el) => reveal.observe(el));
        observers.push(reveal);
      }
    }
    const change = (event: Event) => {
      const target = event.target;
      if (
        target instanceof HTMLSelectElement &&
        target.matches('[data-auto-sort]')
      ) {
        const page = target.form?.querySelector('input[name="page"]');
        if (page instanceof HTMLInputElement) page.value = '1';
        target.form?.requestSubmit();
      }
    };
    const click = (event: MouseEvent) => {
      const target =
        event.target instanceof Element
          ? event.target.closest('[data-cookie-preferences]')
          : null;
      if (target) {
        event.preventDefault();
        window.dispatchEvent(new Event('scholara:open-cookies'));
      }
    };
    document.addEventListener('change', change);
    document.addEventListener('click', click);
    return () => {
      window.removeEventListener('scroll', scrolled);
      observers.forEach((o) => o.disconnect());
      document.body.classList.remove('motion-ready', 'directory-in-view');
      document.removeEventListener('change', change);
      document.removeEventListener('click', click);
    };
  }, [pathname, query]);
  return null;
}
