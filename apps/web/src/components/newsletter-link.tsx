'use client';
export function NewsletterLink() {
  return (
    <button
      type="button"
      className="newsletter-link"
      onClick={() =>
        window.dispatchEvent(new Event('scholara:open-newsletter'))
      }
    >
      Scholarship emails
    </button>
  );
}
