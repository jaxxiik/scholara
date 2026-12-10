# Branding, photos and shared AI discovery verification — 10 December 2026

- **215 Vitest tests passed in 32 files**, including real isolated PostgreSQL tests for Admin/Editor concurrent approval (exactly one success), removal from both queues, partial AI draft privacy/full validation, server-owned provenance, refusal to promote manual staff drafts through AI routes, and rejection of private official URLs and arbitrary banner hosts. Source-image tests cover metadata extraction, SSRF rejection, bounded binary transport, content-type checks and ImageStorage use. Gemini decoder simplification preserves the full local Zod validation.
- **34 distinct Playwright tests passed across batches**: 23 discovery/editorial/assistant/ingestion checks, and 11 branding/photo-review/staff/login/publishing checks. A synthetic local AI draft was completed by an Editor, a controlled photo uploaded before the summary, published once and removed from the Admin queue too; the fictional published fixture was deleted. The real Storage upload/re-encode/public-read/delete probe also passed. No real recommendation was approved by the coding agent.
- Real provider checks: Gemini model listing, structured search planning and extraction all succeeded using the configured key. The initial extraction failed with HTTP 400 because the decoder schema had excessive constraint states; compacting provider-side length/pattern constraints fixed it, while local schema/evidence validation remains complete. Groq authentication returned **401 invalid_api_key**; fallback is not claimed healthy. The running API returned HTTP 200/mode AI, and real 390px Chrome on the current LAN address displayed **AI connected**, a published FAQ reply and no horizontal overflow. The supplied logo was visually inspected in that browser. New LAN origin was explicitly allowlisted; no wildcard CORS.
- Live database actions authorized by the user: registered/enabled the six supplied source pages, disabled automatic AI publication, applied additive migration `20261210010000_ai_review_drafts` (private RLS-enabled table plus unique source/indexes), and ran bounded discovery scans. The successful staged scan fetched three candidates, created **two private pending drafts with imported photos**, and rejected one. Earlier unsuccessful runs remain in history. No source was represented as an official university portal merely because it is an aggregator. No invented opportunity, date or amount was published.
- Hosted schedules/deployment were not enabled. The existing six-hour GitHub workflow still needs a reachable hosted API and repository configuration. Local discovery is available through the Admin-only **Run discovery now** button with DB locking and rate limiting. Browser chat still grounds responses in published, non-sample records and published FAQs; private drafts/support messages are not public assistant context.
- Strict typecheck, ESLint, formatting and production webpack builds passed. `pnpm check:size` passed with supplied brand assets and illustrations: homepage **295,106 B**, sample detail **266,938 B**, including the final hover contrast correction. Uploaded photo bytes depend on content; real source images are re-encoded WebP and Next thumbnails are dimensioned/lazy-loaded. The fixtures measured here use labelled illustration fallbacks.
- Existing `.env.example` contained a real service key. Its exact contents were preserved in an owner-only backup outside the repo; tracked credentials were replaced with placeholders and runtime .env was left intact. Account passwords/API keys were never printed or added to commits. No new package, Docker requirement, student-account feature or email delivery was introduced.

---

# Admin login repair and live account verification — 6 December 2026

- Reproduced the user's exact LAN failure: password visibility worked on localhost but the LAN page did not hydrate, and the unenhanced form defaulted to GET. Added the explicit LAN development/API origin configuration, restarted the real development app, and separated `.next-dev` webpack output from production builds to prevent stale bundle interference.
- The connected Supabase database was missing required staff columns. Deployed the four pending existing migrations: scholarship_full_text, ai_intake, eligibility_scope and staff_rbac. The requested Admin reset then returned PASSWORD_RESET and the demo Editor returned CREATED. Confirmed the stored Admin role/status/hash match the saved configuration without exposing credentials. Unlike earlier verification sections, this repair **did apply migrations and account changes to the connected database**, as authorized by the user.
- Real Chrome verification against the user's LAN address confirmed Show/Hide, incorrect credentials returning HTTP 401 with the exact accessible alert, correct saved Admin credentials returning HTTP 200 and opening the dashboard, and the demo staff password opening the mandatory private-password screen. The demo's private replacement was deliberately left for the staff member. Real JavaScript-disabled Admin login also reached the rendered dashboard, preserved the LAN host/session and put no credentials in the URL.
- Forms now explicitly POST through a validated first-party fallback. Trusted Origin, rate limits and the scoped HTTP-only cookie remain enforced. Login redirects preserve the validated browser origin rather than an internal localhost host. Private pages use same-origin referrer policy (no-referrer would make native POST Origin null). Legacy credential query strings are removed before rendering. No runtime env password bypass or automatic staff reset was introduced.
- **205 Vitest tests in 30 files** cover existing behavior plus native handler input/Origin validation, cookie forwarding, error mapping and trusted LAN redirect preservation. **Nine Playwright login/staff/publishing smoke checks passed** on isolated production services, including JavaScript-disabled invalid credentials and query scrubbing. Lint, strict typecheck, formatting and production webpack builds pass.
- `pnpm check:size` passed: homepage HTML **35,980 B**, JS **152,718 B**, other **100,731 B**, total **289,429 B**; sample detail HTML **9,142 B**, JS **153,432 B**, other **100,731 B**, total **263,305 B**. Both are below 500,000 B. No new migration/dependency was authored for this repair. The real app remains running on 3000/4000; only isolated test services are stopped after checks. Credentials remain only in ignored .env files and were not printed, committed or added to test fixtures.

---

# Private portals and account setup verification — 6 December 2026

- **199 Vitest tests passed in 29 files** with isolated localhost PostgreSQL. New provisioning coverage confirms separate argon2id ADMIN/EDITOR hashes, forced first-login password replacement, credential validation, idempotent setup, preservation of staff private passwords and suspended/revoked status, explicit Admin-only password reset/session invalidation, and refusal to promote an existing Editor.
- Exercised the exact root CLI commands on synthetic localhost accounts: `pnpm accounts:setup` creates accounts, a repeat returns UNCHANGED, and `pnpm accounts:setup --reset-admin-password` resets only Admin while leaving Editor unchanged. Synthetic CLI accounts were removed afterward. No real credentials were printed, provisioned or reset; only blank setup fields were added to the ignored local API .env, preserving existing configured values.
- **30 Playwright tests passed across two batches** under unchanged API rate limits. The three staff tests use /staff/login for Editors, verify mandatory password replacement and return to that private sign-in page, Admin approval, suspension/reactivation and permanent revocation. The other 27 cover discovery/editorial/assistant/publishing flows and the new check that the homepage contains no /admin or /staff links, telephone links, WhatsApp links or telephone text. /staff/login renders correctly with noindex metadata. Direct support still works from Contact.
- Strict typecheck, ESLint, formatting and production webpack builds passed. `pnpm check:size`: homepage HTML **35,977 B**, JS **152,718 B**, other **100,722 B**, total **289,417 B**; sample detail HTML **9,137 B**, JS **153,432 B**, other **100,722 B**, total **263,291 B**. Both pass 500,000 B including fonts. No new dependency or migration; no Docker changes.
- Provisioning is CLI-only, never a server startup hook or an alternate login password source. Changing .env does not reset existing accounts without the explicit Admin reset flag; it never resets staff or reinstates access. The demo Editor uses the same restricted access and private-password workflow as normal staff. Actual user-chosen Admin/demo credentials and live Supabase provisioning remain for the user to configure/run locally. No live Supabase records or deployment were changed.

---

# Public inquiry assistant verification — 6 December 2026

- **194 Vitest tests passed in 28 files**, with isolated native PostgreSQL enabled. New coverage includes bounded shared schemas, untrusted role/context rejection, strict provider planning/fallback/cancellation, combined nationality/worldwide/IELTS criteria, recorded costs and unknown amounts, published-only FAQ evidence, malicious plan rejection, concurrency release, trusted Origin, cookie-less/no-store responses and endpoint rate limits. Real Prisma queries verify that samples, drafts and expired records are excluded and staff attribution is never selected.
- **29 Playwright tests passed across three batches**: three assistant checks, 23 existing discovery/editorial/publishing/ingestion checks, and three staff checks. Batches preserve the unchanged production API rate limits. Assistant checks cover lazy opening, initial focus/Escape/return focus, starter prompts, follow-up questions, source links, clear/close conversation behavior, mobile overflow/reduced motion, explicit rate-limit and basic-mode messages, absence on staff pages, and a real published FAQ response through browser → API → PostgreSQL.
- Strict typecheck, ESLint, formatting and production shared/API/web webpack builds passed. `pnpm check:size`: homepage HTML **36,359 B**, first-load JS **152,718 B**, other assets **100,858 B**, total **289,935 B**; fictional sample detail HTML **9,549 B**, JS **153,432 B**, other **100,858 B**, total **263,839 B**. Fonts are included; the drawer loads on demand. Both pass the 500,000-byte cold transfer budget. Test listings have no banners; representative image sizing remains a release check.
- Visually inspected the actual 375×812 mobile drawer with a live database FAQ answer. It fits without horizontal overflow; the native dialog contains keyboard focus and source links remain readable. No animation library, AI SDK dependency, Docker change, new env variable or database migration was added.
- **Live Gemini/Groq generation was not exercised**: isolated tests explicitly use no provider credentials. Existing structured HTTP transport is covered with controlled provider responses; new plan/fallback behavior is tested deterministically. Real configured model access, latency and quota must still be checked in the intended environment. Missing keys or provider errors produce a labelled basic mode with exact starter support, not invented awards or silently relaxed filters.
- User questions are not saved to browser storage/database or included in application request logs. The UI sends no cookies and discloses optional question processing by the configured provider. Provider retention remains governed by provider policy. Public evidence queries never read private staff/inquiry tables. Per-instance in-memory limits are not a distributed quota. No live Supabase data, hosted deployment or cron configuration was changed. The original Phase 4 student accounts/emails/resources remain unimplemented.

---

# Staff authentication and access verification — 6 December 2026

- **180 Vitest tests passed in 24 files**, including 15 real Prisma/PostgreSQL staff integration tests. Coverage includes own-draft visibility and atomic writes, forged publishing/author fields, ADMIN-only endpoints, approval locking, public author-data removal, suspension/reactivation/revocation, mandatory password change, invalidated old tokens, FAQ visibility and private inquiry storage.
- **All 26 distinct Playwright tests passed across batches** against isolated production webpack web/API servers. The initial combined run passed 24 and hit the unchanged global API rate limit on the last two staff workflows. The separate three-test staff batch then passed completely. No production limiter was raised or disabled. Staff flows cover accessible login feedback/visibility/loading, adding an Editor, forced password replacement, restricted navigation, draft submission/approval, authorship retention, suspension/revocation, public FAQ publishing and private inquiry resolution. Existing discovery/editorial/publishing tests passed.
- Strict typecheck, ESLint, formatting and production shared/API/web builds passed. `pnpm check:size` passed: homepage HTML **36,260 B**, first-load JS **149,542 B**, other assets **99,765 B**, total **285,567 B**; fictional sample detail HTML **9,448 B**, JS **150,266 B**, other **99,765 B**, total **259,479 B**. Both are below 500,000 B including self-hosted fonts. Fixtures have no banner; representative image sizing remains a release check.
- Additive migration `20261206010000_staff_rbac` applied successfully to isolated native PostgreSQL on localhost (no Docker). Existing admins remain active, legacy authors remain unknown, FAQ content is carried forward, and new Faq/Inquiry tables have RLS with no public database policy. **The connected Supabase database was not migrated.** Run `pnpm db:generate` and `pnpm db:deploy`, restart both apps and sign in again. Old version-less JWT cookies intentionally require fresh login. No new environment variables.
- Temporary passwords are shared manually; no invitation email or live email provider call was added. Hosted deployment, live Supabase migration and real-account operation were not exercised. Inquiry contact details stay in ADMIN-only responses; no user identifiers were added to public activity events. Public AI assistant implementation remains pending user approval.

---

# Editorial design, consent and eligibility verification — 6 December 2026

- **165 Vitest tests passed in 23 files**, including real PostgreSQL discovery/facet and ingestion/lease tests. New coverage verifies worldwide normalization, continent/country requirements, explicit exclusions, preservation of mixed legacy eligibility, consent storage, seven nationality matches for a worldwide fixture, and rejection of Ghana for a Nigeria-only explicit scope.
- **23 Playwright tests passed, no skips**, against production webpack builds on isolated ports 3100/4100. Coverage includes one homepage search/four quick filters, immediate sorting preserving filters, two-page/card flows, explicit Specific Countries staff posting with a non-selected African nationality excluded, cookie persistence/withdrawal/dialog Escape, preview dismissal with persistent labels, information/FAQ/WhatsApp links, mobile menu/overflow/reduced motion, plus the prior public/admin/AI-editor smoke suite.
- `pnpm typecheck`, `pnpm lint`, Prettier, shared/API/web production builds and `pnpm check:size` passed. No Turbopack, Docker requirement or public UI library was introduced. Font files are genuine self-hosted WOFF2 Latin variable subsets with committed OFL notices.
- **Cold mobile transfer:** homepage HTML **35,489 B**, JS **149,547 B**, other resources (including fonts) **99,449 B**, total **284,485 B**. Detail HTML **10,100 B**, JS **150,272 B**, other **99,449 B**, total **259,821 B**. Both remain below the 500,000-byte gate. Samples have no banner; representative production imagery still needs a content-specific size run.
- Visually inspected desktop (1440px) and mobile (390px) layouts. Confirmed the two-line hero, legible card titles, two-column desktop alignment, collapsed mobile filters, no horizontal page overflow and the complete footer. Ignored review artifacts: `artifacts/editorial-desktop.png` and `artifacts/editorial-mobile.png`.
- `20261206000000_eligibility_scope` applied successfully to disposable native PostgreSQL with all five committed migrations. It adds the enum/index/checks, safely classifies legacy rules and refreshes only identified original seed names. It does not delete records or rename real scholarships. Sample IDs/slugs remain stable; their existing dedupe identifiers are preserved until the next staff save. The connected Supabase database was not migrated.
- Optional client activity events now require analytics consent and stop on withdrawal; essential staff cookies/checklist storage keep working. The privacy page describes the current behavior and does not claim legal certification. No social/advertising tracking scripts or visitor Google Fonts requests were added.
- Per the user’s clarification, no embedded public AI assistant or new staff-account management was added. Existing ADMIN/EDITOR authentication, moderation, ingestion and AI tools remain. No hosted deployment, cron activation or GitHub push was performed.

After reviewing, run `pnpm db:generate`, `pnpm db:deploy`, and restart `pnpm dev`. No new environment variable, reset or reseed is needed. Existing mixed/excepted eligibility remains under Not specified / existing rules until a staff member explicitly changes its scope.

---

# Phase 3 verification — 2 December 2026

- **156 Vitest tests passed in 21 files**, including real Prisma/PostgreSQL tests. Coverage includes nullable/strict extraction schemas, provider JSON/fallback behavior, source evidence removal, copied/unsupported numeric prose, low confidence, expired applications, unsafe URL/address rejection, DNS pinning/redirect checks, robots rules/caching, RSS parsing, retry cooldown, exact/fuzzy intake-cycle dedupe, pending/auto-publish decisions, HEAD/GET checks, token-owned lock overlap/release and retained run history.
- **18 Playwright tests passed, no skips**, against the isolated production webpack web build and local API. Includes all Phase 2 flows plus mocked Magic Paste autofill (unknown funding/GPA remain blank; no scholarship is saved) and real disabled-source create/edit/delete. Public sample notices, noindex, costs, checklist persistence and admin publishing still pass.
- Lint, strict typecheck, production builds, formatting and `pnpm check:size` passed. The final cold-mobile report measured homepage HTML **28,370 B**, first-load JS **145,081 B**, other resources **4,595 B**, total **178,046 B**; sample detail HTML **7,123 B**, JS **145,938 B**, other **4,595 B**, total **157,656 B**. Both pass the 500,000-byte budget. Fixtures have no banner; remeasure representative images before launch.
- Migration `20261202030000_ai_intake` applied successfully to isolated native PostgreSQL: nullable intakeYear with range check, ingestion scheduling index and disabled default for new sources. It does not convert/reseed scholarships or alter existing source enablement. The connected Supabase database was not migrated.
- Both real secret-protected job endpoints returned HTTP 200 against the isolated database with empty enabled-source/non-sample queues; no source was silently enabled. Job service tests separately exercise extraction, moderation, auto-publish, failures and link updates with controlled network/provider fixtures.
- A real guarded HTTPS HEAD probe to example.com returned HTTP 200, confirming the pinned-address transport works beyond mocks. Private/reserved-address and robots behavior were verified using controlled tests, not probes against private networks.
- **Live Gemini/Groq generation was not exercised**: neither key is configured in the local API environment. Direct provider HTTP contracts were checked against official Google/Groq documentation and tested with deterministic responses. Production model access, quotas, source-specific markup and a deployed GitHub cron run remain environment-dependent checks. No credentials, real sources or production data were changed; Phase 4 emails/accounts/resources remain unimplemented.
- Dependencies added only to API: cheerio (HTML cleaning/target links), rss-parser (RSS/Atom), robots-parser (crawl rules), ipaddr.js (address classification), zod-to-json-schema (shared contract conversion). No public UI dependency was added. Web scripts remain webpack; Dockerfile was untouched.

Run `pnpm install --frozen-lockfile`, `pnpm db:generate`, `pnpm db:deploy`, configure API-only GEMINI_API_KEY (optional GROQ_API_KEY), and `pnpm dev`. Add/review sources under `/admin/ingestion`; scheduled execution stays gated until repository variables/secrets are configured. See README for bounds, configuration and failure behavior.

---

# Complete Phase 2 verification — 2 December 2026

This section supersedes the earlier Phase 2 measurements and immediate-expiry behavior documented below.

- All three committed Prisma migrations applied successfully to an isolated native PostgreSQL database, including the weighted English full-text function and GIN expression index. No Docker was used; no migration or seed was run against the connected Supabase database.
- Vitest: **95 passed in 14 files**, including real Prisma/PostgreSQL tests for indexed text fields, weighted relevance, stable pagination, multi-value filters, exclusions, rolling/30-day windows and filtered facet counts. UTC date/grace boundaries, cache TTL/error handling and JSON-LD escaping/structure have unit coverage.
- Playwright: **16 passed, no skips**, against the isolated production webpack build. Includes combined filtering/shareable URLs, African toggle, multi-value reloads, native GET search with JavaScript disabled, cost columns, sample noindex/sitemap exclusions, real empty-collection 404, recent closed 200, old expired 410, mobile overflow/keyboard collapse, country aliases, and real admin login/create/publish/edit/delete with checklist persistence.
- Production shared/API/web builds, strict typecheck, ESLint and formatting passed. Existing user dev servers on ports 3000/4000 were not replaced. Temporary test servers used 3100/4100; temporary size-check servers used automatic loopback ports.
- Inspected the 375px mobile homepage screenshot; no horizontal overflow. All test fixtures are labeled fictional and isSample=true. Sample event calls are suppressed and no official application button is shown.

## Enforced cold mobile transfer budget

`pnpm check:size` builds with webpack and checks a fresh browser context at 375×812 per page. It measures network transfer for HTML, first-load JavaScript and remaining resources, blocks event POSTs, writes ignored `artifacts/size-report.json`, and fails above **500,000 bytes** per page.

| Page                               |     HTML | First-load JS |   Other |         Total |
| ---------------------------------- | -------: | ------------: | ------: | ------------: |
| Homepage                           | 28,367 B |     145,081 B | 4,595 B | **178,043 B** |
| Sample detail with costs/checklist |  7,124 B |     145,938 B | 4,595 B | **157,657 B** |

These measurements use fictional fixtures without a banner. Real image/content sizes can change transfer; rerun `CHECK_SIZE_DETAIL_SLUG=<published-slug> pnpm check:size` on representative content before launch. This is a transfer-budget check, not a claim about mobile CPU speed, real 3G latency or search-engine rich-result eligibility. JSON-LD uses properties from the [Schema.org EducationalOccupationalProgram definition](https://schema.org/EducationalOccupationalProgram) and BreadcrumbList, validated locally with Zod; no external rich-results submission was made.

## Apply locally / Supabase

Run `pnpm db:generate` and `pnpm db:deploy` before starting this version. The new `20261202020000_scholarship_full_text` migration adds only a function/index, needs no extension or data reset, and preserves records. Existing pending Fellowship migration is applied automatically too. No new production environment variables are required. Read README for optional local integration/browser/size-test variables.

The earlier real Supabase banner read/upload/delete and dashboard checks remain recorded below. This pass verified discovery against disposable PostgreSQL; live production deployment, live-data full-text performance and representative banner-heavy transfer were not exercised. Phase 3/4 adapters/jobs remain unimplemented placeholders.

---

# Admin dashboard login fix — 2 December 2026

The dashboard failed after authentication because the configured Supabase transaction-pooler DATABASE_URL (port 6543) omitted `pgbouncer=true`. Read-only parallel queries reproduced PostgreSQL `42P05` / prepared statement already exists. The same queries passed with the pooler settings enabled.

Updated the ignored local DATABASE_URL with `pgbouncer=true&connection_limit=5` without changing credentials or DIRECT_URL. Added runtime normalization for recognized Supabase transaction-pooler endpoints so the application, seed and admin-create CLI share a compatible Prisma client. Other provider, direct, session and local connections remain unchanged. Failed admin API calls now log only route, HTTP status and request ID, never cookies or credentials.

Verified against the actual configured Supabase database: admin session and analytics endpoints both returned HTTP 200, and an isolated browser session rendered the local dashboard successfully. The browser token existed only in memory and expired after two minutes; no account password or data was changed. All 75 tests passed, including 8 new pooler URL regression cases; typecheck, lint and production build passed. No migration is required for this fix.

---

# Phase 2 verification — 2 December 2026

Implemented country-name pickers and discovery without converting existing ISO country columns. `FELLOWSHIP` is an additive enum migration, tested only on a separate temporary PostgreSQL database; it has not been applied to the connected Supabase database.

## Final checks

| Check                                     | Result                                                                                                                                          |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck`                          | Passed across shared, API and web                                                                                                               |
| `pnpm lint`                               | Passed                                                                                                                                          |
| `pnpm exec prettier --check .`            | Passed                                                                                                                                          |
| `pnpm test`                               | 67 passed in 9 files                                                                                                                            |
| `pnpm build`                              | Passed using production Node environment and webpack                                                                                            |
| Playwright against final production build | 11 passed, no skips                                                                                                                             |
| Both Prisma migrations                    | Applied successfully to isolated PostgreSQL; Fellowship filtering exercised against the new enum                                                |
| Real Supabase Storage                     | Upload, public WebP read-back and deletion passed against the existing bucket                                                                   |
| Real browser upload                       | File input → first-party proxy → authenticated API → existing bucket → editor URL → Next.js image optimization passed; temporary object removed |
| Existing services                         | User web/API on ports 3000/4000 were left running; test services used 3100/4100 and a separate local database                                   |

The browser suite verifies keyboard host-country selection, multi-country selections saving and displaying full names, all simultaneous discovery filters, African toggle preservation, readable and legacy country routes, degree landing constraints, canonical/OpenGraph/JSON-LD metadata, safe Markdown, financial transparency, checklist persistence, full draft/publish/edit/delete, invalid filter feedback, mobile overflow, true HTTP 410 for expired awards, and Fellowship/closing-soon filtering for Türkiye.

Unit tests additionally cover all-country catalog round trips and unique slugs, aliases, readable API country input, URL serialization/pagination, country exclusions, no-IELTS filter grouping, anonymous event fields/sample exclusion, invalid/unverified/dead-link badge behavior, and Supabase Data API URL normalization.

## Mobile network sample

Cold browser contexts at 375 × 812, using navigation plus resource transfer sizes:

| Page                             | Transferred bytes | Content width | Admin resources |
| -------------------------------- | ----------------: | ------------: | --------------: |
| Homepage                         |           167,720 |         375px |               0 |
| Country + degree filtered search |           166,933 |         375px |               0 |
| Scholarship detail               |           161,785 |         375px |               0 |

All sampled pages were below the 500 KB target and had no horizontal scrolling. Search and detail screenshots were inspected. These measurements use labeled fake sample records without banners; production image/content sizes and real mobile networks will vary. Banners use responsive Next.js image optimization and WebP/AVIF.

## Storage diagnosis and configuration

The supplied `SUPABASE_URL` ended in `/rest/v1/`. Appending Storage routes to that Data API path returned HTTP 404. API configuration now normalizes this setting to its project origin. The non-secret image-host URL was added to the web app's ignored local environment; no service key was copied there.

An initially proposed bucket-creation action was rejected by automatic approval review because it would provision persistent public storage. No bucket or policy was created or changed. Correcting the endpoint allowed the existing public bucket to pass verification, so no approval remains necessary. Each verification upload was deleted by its exact generated object key.

## Apply this update

```sh
pnpm install --frozen-lockfile
pnpm --filter @scholara/shared build
pnpm db:generate
pnpm db:deploy
```

Restart web/API dev processes after migration and image-host configuration reload. There is no country data conversion and no reseed/reset requirement. The only new database command applies `20261202010000_fellowship`, which preserves POSTDOC and existing records.

No hosting deployment, ingestion job, student authentication or email sending was performed. Automatic official-link checks remain Phase 3: Phase 2 badges depend on an actual recorded successful check, and a newer failed check suppresses the verified label. Country/degree facets exclude expired/unpublished records and retain other active criteria. Anonymous events contain no student identity; sample events are ignored.

---

# Phase 1 verification — 2 December 2026

Story verified: an administrator signs in through the web proxy, saves a private scholarship draft through Express/Prisma, publishes it, sees the refreshed public detail, updates it and deletes it.

## Results

| Check                                       | Result                                                                                   |
| ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm lint`                                 | Passed                                                                                   |
| `pnpm typecheck`                            | Passed across shared, API and web; web generates Next route types first                  |
| `pnpm exec prettier --check .`              | Passed                                                                                   |
| `pnpm test`                                 | 44 tests passed in 5 files                                                               |
| `pnpm build`                                | Passed; final API and web changes also rebuilt individually                              |
| `pnpm test:e2e` against compiled apps       | 4 passed, no skips; installed Google Chrome used                                         |
| Initial migration on isolated PostgreSQL 17 | Applied successfully; migration history up to date                                       |
| Seed                                        | Exactly 10 fictional samples initially: 7 published, 3 drafts; all isSample=true         |
| RLS                                         | Enabled on all 12 application tables                                                     |
| DB job lock                                 | Concurrent acquisition rejected with 409; lock released after completion                 |
| Alert constraints                           | Invalid daysBefore=7 rejected; duplicate 14-day alert rejected; parent deletion cascaded |
| Mobile homepage / editor                    | Both content widths = viewport width = 375px; screenshots inspected                      |
| Public homepage network sample              | 149,135 transferred bytes (navigation + resource timing), no admin chunks requested      |

The four Playwright tests cover public rendering and protected admin redirect; admin noindex metadata; safe failed-login feedback; and real login → add covered/out-of-pocket costs and documents → save draft → confirm public API 404 → publish → public financial detail → persist a checklist across reload → edit → delete.

Unit/API tests cover input constraints, unknown amounts, GPA consistency, deadline/rolling conflicts, unique document keys, eligibility exclusions, pagination, login success/failure, scoped/expired/incorrect JWT rejection, deleted-admin sessions, cookie clearing, CORS/Origin protection, cron secrets, unpublished and expired records, publication timestamps, link verification reset, banner host restrictions, image format validation/re-encoding and storage failures.

## Environment and limits

Verification used Node 26.12.0, pnpm 10.24.0, a dedicated temporary PostgreSQL database on port 55439 and synthetic test credentials. Existing user databases/accounts were not used. Test credentials are not included in the project. Temporary servers were stopped after verification.

Turbopack failed while binding its internal worker port in this managed environment, including an elevated retry. The supported Next.js webpack option passed; web dev/build scripts select it explicitly. A stalled Sharp Homebrew environment probe was terminated during installation so bundled native binaries could be used. The dependency install completed and the lockfile is committed.

Live Supabase Storage was not exercised because no project credentials were supplied; the image provider was tested with mocked Storage HTTP responses and real raster conversion. Supabase database networking/pooling and Vercel/Render deployments were not provisioned or exercised. Docker image execution was not tested because the Docker daemon was unavailable. The local PostgreSQL migration and Prisma access path were tested directly.

Only the homepage transfer budget was sampled; final detail-page/image budgets and broader device/accessibility audits belong to Phase 2. Full filtering UI, landing pages, rich Markdown rendering, accurate web 410 responses and event collection remain Phase 2. AI/provider execution and job bodies remain Phase 3/4, explicitly return 501 and have no enabled schedule.
