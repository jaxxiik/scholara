# Sunrise design review

Captured 15 December 2026 at **390px** and **1280px**, Chrome, device scale 1. The homepage, country landing and detail images are full-page captures; footer images show the complete footer. Development indicators are hidden during capture. Cookie preferences are Essential Only. Footer captures hide the floating assistant to reveal every link.

The server used a disposable localhost database. Scholarship content is explicitly labelled fictional preview data, not real opportunities. No production records were created or published for these screenshots. Screenshots live outside public/ and add nothing to page transfers.

| Page               | Mobile                    | Desktop                     |
| ------------------ | ------------------------- | --------------------------- |
| Homepage           | [390px](homepage-390.png) | [1280px](homepage-1280.png) |
| Country landing    | [390px](landing-390.png)  | [1280px](landing-1280.png)  |
| Scholarship detail | [390px](detail-390.png)   | [1280px](detail-1280.png)   |
| Footer             | [390px](footer-390.png)   | [1280px](footer-1280.png)   |

CSS source increased from **44,989 to 50,732 B** (+5,743 B). Production compiled CSS increased from **41,443 to 45,642 B** (+4,199 B); equivalent gzip size increased from **10,266 to 10,992 B** (**+726 B**). No new dependencies or client component were added.

`pnpm check:size` passed: homepage **292,521 B**, detail **270,491 B**, below 500,000 B each. These are cold transfer measurements for the included local preview content; real photos/content can change totals.

Contrast measurement hides text glyphs temporarily and compares each visible text foreground against every rendered pixel within its text range, including the diagonal pattern and gradients. Clipped screen-reader labels and floating overlays are excluded. Both widths and all three page types pass: minimum **6.04:1** hero and **8.05:1** footer, above normal-text AA 4.5:1. The bright gold pool contains no white prose. Form placeholders use solid white backgrounds. This is a check of these viewport/content combinations, not a certification of all future pages.

The admin login was separately checked: cream background, no background image/gradient and no sunrise component. A subsequent user request restores cap-only eight-second 3D motion without a checkbox; reduced-motion preferences still disable it. The captured pages and their backgrounds remain static. Gradients use explicit mobile/desktop pixel radii for browser compatibility; there are no blur, backdrop-filter or fixed-background effects.

Raw measurements are in [sunrise-checks.json](sunrise-checks.json). Lint, typecheck, 248 Vitest tests, production webpack build and two homepage Playwright checks passed.

The homepage captures were refreshed after correcting cap placement: the animated cap is now mounted on the homepage itself, beside the headline. Browser checks confirmed visibility and changing 3D transforms at both widths, no checkbox and no horizontal overflow. Latest cold-transfer totals after that correction: homepage **292,797 B**, detail **270,593 B**. The detailed sunrise-checks.json report above records the original sunrise verification run.
