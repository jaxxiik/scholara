# Scholara

A scholarship publishing foundation for clear eligibility, transparent costs and direct official links. Phases 1–3 are implemented locally. Database country values remain ISO codes; all country controls, public labels and country URLs use real names. No hosting deployment was performed.

## Requirements

Node.js 22 LTS (or newer), pnpm 10.24.0, and PostgreSQL 17 (Supabase in production). Enable pnpm with `corepack enable && corepack prepare pnpm@10.24.0 --activate`, or `npm install -g pnpm@10.24.0` if Corepack is unavailable.

## Local setup

```sh
cd /Users/a/Documents/Scholara
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Edit these files locally. Generate three different secrets with `openssl rand -hex 32`; use matching ADMIN_JWT_SECRET and REVALIDATE_SECRET in both apps. Never paste secrets into chat or commit them. Set API DATABASE_URL and DIRECT_URL to your Supabase pool/direct URLs. On IPv4-only machines, use the Supabase session pooler for DIRECT_URL.

Docker is not required. The configured Supabase database works for local development. For isolated tests, an optional native PostgreSQL installation can be used instead:

```sh
initdb -D /tmp/scholara-pg -U scholara -A trust
pg_ctl -D /tmp/scholara-pg -l /tmp/scholara-pg.log -o '-p 55441 -h 127.0.0.1' start
createdb -h 127.0.0.1 -p 55441 -U scholara scholara
```

Set DATABASE_URL and DIRECT_URL to `postgresql://scholara@127.0.0.1:55441/scholara` for this disposable loopback-only database. Never enable trust authentication on a public host.

```sh
pnpm --filter @scholara/shared build
pnpm db:generate
pnpm db:deploy
pnpm db:seed
# Read a password without showing it or writing it in shell history (zsh):
read -s 'ADMIN_CREATE_PASSWORD?New admin password (12+ characters): '
export ADMIN_CREATE_PASSWORD
pnpm admin:create
unset ADMIN_CREATE_PASSWORD
pnpm dev
```

Open http://localhost:3000 and http://localhost:3000/admin/login. API health: http://localhost:4000/health. The CLI prompts for email, refuses duplicate accounts and never creates default credentials. Development cookies omit Secure on HTTP localhost; production cookies always use Secure, HttpOnly, SameSite=Lax.

`pnpm db:migrate --name descriptive_change` creates subsequent development migrations; `pnpm db:deploy` applies committed migrations without prompts. Seeding is idempotent and inserts ten **fictional** records (seven published demos, three drafts), all `isSample=true`, with example.com URLs. They have no apply button, are noindex and excluded from sitemap. Delete them before a public launch.

## Editorial design and eligibility update — 6 December 2026

The public experience uses Warm Alabaster (#F6F7F2), Deep Forest Green (#133022), Electric Lime (#B8F36A) and white bordered cards. Newsreader display type and Plus Jakarta Sans UI/body type are self-hosted WOFF2 Latin variable subsets; their OFL licenses are included in `apps/web/public/fonts`. No visitor requests to Google Fonts, animation library or social tracking scripts are required.

- Sticky blurred header with Find Scholarships, How We Verify, About, Contact with keyboard-friendly native mobile menu. Staff login links are private and omitted from public navigation.
- One homepage search, four URL-synced quick filters, an explicitly illustrative coverage showcase, responsive directory, immediately submitted sorting (Apply filters remains the no-JS fallback), full-height sidebar and bottom-aligned card links. IntersectionObserver reveals and docking use normal document scrolling; reduced-motion preferences disable transitions. Filters remain plain GET forms.
- Dedicated `/about`, `/how-we-verify`, `/contact`, `/faq` and `/privacy` pages; four-column footer, vector social placeholders and the supplied WhatsApp support link. Privacy is a readable page, cookie preferences a native focus-contained dialog.
- First-visit consent card with Accept All and Essential Only. Choice is stored under `scholara-consent-v1`. Optional VIEW/OUTBOUND_CLICK events stay off until analytics is enabled; changes apply without a reload and also synchronize across tabs. Staff session cookies, local document checklists and privacy preferences are essential features. No ad tracking has been introduced. Future optional categories must change the consent version before activation.
- Seed examples have editorial fictional names and remain isSample=true. A dismissible Preview Mode notice lasts for the tab session; persistent small Preview labels remain after dismissal. Samples keep noindex, sitemap exclusion and no application button. The display adapter also cleans the known legacy seed presentation; it never renames real records.

### Eligibility scope and migration

Run `pnpm db:generate` and **`pnpm db:deploy`**, then restart both apps. Migration `20261206000000_eligibility_scope` adds the indexed EligibilityScope enum/column and consistency checks. It backfills safe worldwide/continent/country rules, preserves mixed or globally excluded legacy rules as UNSPECIFIED, and refreshes only the original sample seed titles/providers. It does not rename real listings, reset data or create student accounts. No reseed or new environment variables are required. This migration was tested on disposable native PostgreSQL; it has not been applied to your live Supabase database.

The staff editor now offers Open Worldwide, Entire Continent(s), Specific Countries, and an explicit Not specified / existing rules option for legacy data. Worldwide normalizes to GLOBAL and cannot have country exclusions. Continent scopes match each member nationality. Specific Countries stays limited to the selected countries even when some are African; the broad legacy African flag cannot widen an explicit country scope. Explicit exclusions always win. The API and URL filters accept `eligibilityScope=WORLDWIDE|CONTINENTS|COUNTRIES`, combinable with nationality, region and the existing search filters. Counts use the same predicates.

The editorial redesign preceded the separately approved staff-access and public-assistant updates documented below. Existing moderation and AI publishing tools are preserved. The public shell now has small client components for consent, preview dismissal and progressive enhancement in addition to the checklist; public data/results remain server rendered.

## Phase 3: AI-assisted publishing and ingestion

Apply the additive `20261202030000_ai_intake` migration with `pnpm db:deploy`, then restart the API and web. It adds nullable Scholarship.intakeYear (with a year-range constraint), an ingestion-source scheduling index and a disabled default for new sources. Existing records, statuses and source settings are preserved. No reset, reseed, Docker or Supabase Auth is required. All application data still goes through Prisma.

### Configure and use

1. Set **GEMINI_API_KEY** on the API; optionally set **GROQ_API_KEY** for fallback. `LLM_PROVIDER=gemini` is the default, with Groq used if a Gemini request or structured response fails. `LLM_PROVIDER=groq` selects Groq directly. Keys never reach the browser or logs. Neither key is required to use manual publishing.
2. Defaults: `GEMINI_MODEL=gemini-3.5-flash-lite`, `GROQ_MODEL=openai/gpt-oss-20b`, `AI_MIN_CONFIDENCE=0.85`, `INGESTION_MAX_ITEMS=3`, `CRAWLER_USER_AGENT=ScholaraBot/1.0`. Optionally append your actual public contact/About URL to the user agent. Model names are configurable because provider availability and free-tier quotas change. Defaults were checked against [Google’s Flash-Lite documentation](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) and [Groq structured-output documentation](https://console.groq.com/docs/structured-outputs). No paid gateway or provider SDK is required.
3. Open **Admin → Scholarships → New scholarship → AI Magic Paste**. Provide a page URL, or paste text with its original source URL. “Extract and replace editor” replaces unsaved fields with an **unsaved DRAFT**. Review missing fields and warnings, correct the draft, then explicitly Save draft or Publish. This tool never saves or publishes by itself and ignores autoPublish. Unknown required classifications remain blank instead of selecting a guessed country/funding/degree.
4. **Admin → Ingestion** (ADMIN role) manages RSS/Atom feeds and targeted scholarship pages/listings, enabled flags and the latest 30 run histories. New sources are disabled until explicitly enabled. Configure specific scholarship pages or same-origin listings whose links contain scholarship/fellowship/funding/award terms; the scraper falls back to the configured page itself when no candidate links exist. This is HTML extraction, not headless browsing, PDF parsing or site-wide crawling.
5. Keep **Settings → Automatically publish AI pipeline items** off for moderation. When explicitly enabled, only complete, sufficiently confident items with an available official link can publish automatically. Failed link checks keep an item PENDING_REVIEW. Magic Paste always requires manual publishing.

### Extraction, crawl and duplicate behavior

Both providers request JSON Schema output, validate every response with shared Zod, reject incomplete/malformed responses and use null for absent facts. Provider requests time out after 20 seconds; Magic Paste has a 55-second overall budget. Source content is untrusted data, never instructions. Numeric facts, amounts/currencies, full dates, explicit intake years and official URLs require source excerpts; unsupported values are removed with review warnings. Copied passages (18 consecutive normalized words) and unsupported numeric claims in prose are removed. Low-confidence results are rejected. Ingestion rejects expired applications, missing mandatory facts or evidence warnings rather than inserting fabricated defaults; rejected items are summarized in run history for manual follow-up. These checks reduce hallucination risk, but are not a substitute for editorial verification.

URL fetches allow public HTTP(S) on standard ports only, reject credentials/private/reserved/link-local IPs, validate all DNS results and pin the validated address for the actual connection while preserving TLS hostname checks. Every redirect is checked again; HTTPS downgrade is rejected. Ingestion checks robots.txt before each redirected destination is requested, respects crawl delays (minimum one second), identifies its user agent, limits page bodies to 2 MB and robots files to 128 KB, and caches pages for five minutes (bounded to 16) and robots policies for ten minutes (bounded to 100). Unavailable/denied robots policies fail closed; missing policies (404/410) allow crawling. Source text sent to providers is capped at 60,000 characters.

Each job inspects up to five oldest-run enabled sources and up to 50 candidates per source, with a configurable global extraction budget (default three). Already-known URLs do not consume that extraction budget. Recently failed candidate fingerprints receive a 24-hour retry cooldown using run-history JSON, so bad feed entries do not starve later candidates. Fetched means inspected candidates; errors record codes/item indexes and hashes, not source content, credentials or raw exception messages.

Deduplication uses canonical source URLs (tracking parameters/fragments removed), a unique provider/title/year hash and conservative fuzzy provider/title matching among up to 500 recent same-country candidates. Explicit intakeYear takes precedence; existing deadline-year/rolling fallback behavior is retained when absent. Unknown intake years remain null in stored scholarship data. Different known cycles are kept separate. Source URL uniqueness means one extracted scholarship per dedicated source page. Pipeline URLs append a stable short hash to avoid collisions between unrelated awards sharing a title. Unique-index races count as duplicates.

### Schedule and link verification

`.github/workflows/jobs.yml` runs every six hours and supports manual workflow dispatch, **gated by `SCHOLARA_JOBS_ENABLED=true`**. Set repository variable `SCHOLARA_API_URL` and Actions secret `SCHOLARA_CRON_SECRET` to match API CRON_SECRET. The workflow wakes `/health`, then calls only `/jobs/ingest` and `/jobs/verify-links`; it never invokes Phase 4 emails. No in-process cron exists.

Both jobs require `X-Cron-Secret`, acquire separate token-owned database leases (409 on overlap), enforce a 120-second work budget and release their lease in finally. The 15-minute lease outlasts the bounded network work; a process crash leaves a lease until expiry. HTTP 200 includes counts and budgetExceeded; source/item failures are represented in those counts and run history. Configure an AI key before enabling ingestion sources. To run a job locally with CRON_SECRET already exported securely:

```sh
curl --fail -X POST -H "X-Cron-Secret: $CRON_SECRET" http://localhost:4000/api/v1/jobs/ingest
curl --fail -X POST -H "X-Cron-Secret: $CRON_SECRET" http://localhost:4000/api/v1/jobs/verify-links
```

Link verification processes up to 20 published non-sample items last checked more than seven days ago. It tries HEAD, then GET for 403/405/501, and records a verification timestamp only for a final 2xx response. A failed check records linkCheckFailedAt so the public badge reports the failure. Updates match both id and the unchanged official URL, preventing a stale check from verifying an edited link. Publication and link updates invalidate API facets and Next cache tags.

Additional ADMIN API routes: GET/POST `/admin/ingestion/sources`, PUT/DELETE `/admin/ingestion/sources/:id`, GET `/admin/ingestion/runs`. Magic Paste is POST `/admin/ai/magic-paste`, accepting `{url}` or `{text,sourceUrl}`. Admin cookies, trusted Origin checks, role checks and the existing stricter AI rate limit apply. Job endpoints use only the cron secret.

## Phase 2 update

- Plain GET search forms provide server-rendered, combinable multi-country, multi-degree and multi-funding filters, nationality/region eligibility, English requirements, deadline windows, relevance sorting and pagination. URLs carry readable country names; ISO codes remain in Prisma. A one-tap African-students toggle preserves other filters. Desktop sidebar/mobile collapsible filters include active chips and clear-all.
- PostgreSQL weighted English full-text search covers title, provider, summary, tags and fields of study. A GIN expression index backs parameterized Prisma raw queries; user input is never interpolated as SQL. Facets respect **all applied criteria**, are cached for 15 seconds in a bounded in-process cache, and are invalidated after publishing changes.
- Country, degree and Africa landing pages have unique introductions, canonical/social metadata and internal links. Empty base collections return a real HTTP 404. Old country-code routes redirect to readable slugs.
- Cards display full country names/flags, degrees, funding, English proof, deadlines and lazy fixed-size image thumbnails. Details add timestamped verified links, covered/out-of-pocket lists, eligibility, related awards and a server-rendered countdown. Unknown values and documents say **Not specified**; no invented preparation requirements.
- The small document checklist saves browser-local progress across reloads. With optional analytics permission, it sends cookie-less anonymous view/click events for real listings; the public shell also supports consent and preview preferences. No student account or identifier is stored. The official link uses `noopener noreferrer nofollow`.
- Discovery hides expired items. Detail pages retain an **Applications closed** banner for 30 UTC calendar days after the deadline, then return HTTP 410. Dynamic sitemaps exclude samples and items beyond that grace period; country/degree/Africa entries require an active non-sample result. Samples show persistent **Preview** labels and a dismissible Preview Mode notice, are noindex, and never show an application button.
- OpenGraph/Twitter metadata, escaped/validated EducationalOccupationalProgram plus BreadcrumbList JSON-LD, robots, skip navigation, focus states and an About/how-we-verify page are included. An empty reserved ad slot avoids future layout shift; no advertising integration exists.
- `pnpm check:size` builds with webpack, starts temporary local API/web servers and measures cold mobile HTML, first-load JS and other resource transfer. It fails if either homepage or detail exceeds 500,000 bytes; report: `artifacts/size-report.json` (ignored).
- Country-name admin pickers and the existing Supabase banner adapter remain in place. A pasted Supabase `/rest/v1/` URL is normalized to the project origin. Web needs the same non-secret SUPABASE_URL for image allowlisting; never copy the service key to web. Uploads never create buckets or change access policies.

### Apply after pulling this update

```sh
pnpm install --frozen-lockfile
pnpm --filter @scholara/shared build
pnpm db:generate
pnpm db:deploy
pnpm dev
```

The committed migrations are additive: `20261202010000_fellowship` adds FELLOWSHIP (preserving POSTDOC), and `20261202020000_scholarship_full_text` creates the immutable weighted `public.scholarship_search_document` function and GIN expression index. Run `pnpm db:deploy` before starting this version. Existing migration history ensures only pending migrations run. No extension, country conversion, data reset or reseed is needed. These migrations were verified on an isolated native PostgreSQL database; this update does not apply them to your live Supabase database. Restart web/API processes after applying them.

To verify configured banner storage again:

```sh
pnpm storage:verify
```

This reads existing bucket metadata, uploads one tiny generated raster, verifies public WebP read-back and deletes only that new verification object. It creates no bucket or access policy and never prints credentials.

For closed/expired/Fellowship browser fixtures, use only a disposable localhost PostgreSQL database. With DATABASE_URL/DIRECT_URL pointing to that local database, run:

```sh
pnpm db:deploy
pnpm db:seed
ALLOW_TEST_FIXTURES=true pnpm --filter @scholara/api exec tsx scripts/seed-discovery-fixtures.ts
E2E_DISCOVERY_FIXTURES=true pnpm test:e2e
```

The fixture script refuses remote database hosts. All inserted awards are explicitly fake and isSample=true. Supply synthetic E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD for the admin browser test. Public discovery tests assume the sample seed is available; never run destructive publishing tests against production.

## Implemented

- Full future-ready Prisma schema and initial PostgreSQL migration, indexes, private RLS tables, SQL checks and sample seed.
- Express routes/controllers/services/repositories, validated environment/requests, structured redacted logs, request IDs, security headers, strict CORS/Origin checks, global/login/AI rate limiting, argon2id admin JWT auth and CLI.
- Scholarship CRUD, pending moderation / bulk approval, settings, analytics summaries and banner upload via `ImageStorage`. Prisma alone accesses application data; Storage uses server-side REST upload.
- Next admin session checks in proxy and server layout, login/dashboard/list/full editor/draft/publish/delete, moderation/settings/analytics. Costs and documents use labeled add/remove form rows; blank amounts remain unknown. Multi-select degrees/regions, comma-separated tags and searchable country-name pickers keep dependencies small.
- Lightweight server-rendered public list and detail, query/degree/African toggle, transparent costs, eligibility snapshot, local checklist, metadata, canonical URLs, sitemap/robots/JSON-LD, shared-secret on-demand revalidation. A failed revalidation does not lose a successful save; 60-second ISR is the fallback.
- Gemini/Groq structured extraction, unsaved Magic Paste drafts, RSS/targeted HTML ingestion, source/run administration, deduplication and periodic link verification. Email remains an interface only; `/jobs/deadline-alerts` returns 501 until Phase 4.

## API

All routes below start with `/api/v1` except `/health`.

| Route                                                                | Purpose                                                 |
| -------------------------------------------------------------------- | ------------------------------------------------------- |
| POST /admin/auth/login, /logout; GET /admin/auth/me                  | Own scoped admin cookie                                 |
| GET /scholarships, /scholarships/:slug                               | Active public search; detail has 30-day closed grace    |
| GET /meta/filters, /sitemap-data                                     | Filtered facet counts and indexable URL collections     |
| GET/POST /admin/scholarships; GET/PUT/DELETE /admin/scholarships/:id | Validated full-object CRUD                              |
| POST /admin/banners                                                  | Multipart `image`, JPEG/PNG/WebP, 5 MB, re-encoded WebP |
| GET /admin/moderation; POST /admin/moderation/:id/approve or /reject | Pending queue / publish / return to draft               |
| POST /admin/moderation/bulk-approve                                  | `{ "ids": ["cuid"] }`                                   |
| GET/PUT /admin/settings                                              | `{ "autoPublish": false }` (ADMIN writes only)          |
| GET /admin/analytics                                                 | Status counts and anonymous event totals, last 30 days  |
| POST /admin/ai/magic-paste                                           | Validated extraction into unsaved review fields         |
| POST /jobs/ingest, /jobs/deadline-alerts, /jobs/verify-links         | Secret-protected leased jobs; emails remain 501         |

Discovery inputs (validated in shared Zod):

- `degreeLevel`, `hostCountry`, `fundingType`: repeated parameters or comma-separated values; OR within a criterion, AND between criteria. Example: `hostCountry=DE&hostCountry=GB&degreeLevel=MASTER&fundingType=FULL`. The web serializes readable slugs, such as `hostCountry=germany&degreeLevel=masters`.
- `eligibleCountry` (ISO alpha-2), `eligibleRegion`, `openToAfricanStudents=true|false`. Legacy `nationality` and `region` aliases remain supported. Country eligibility includes its region/global eligibility; exclusions take precedence.
- `englishRequirement=REQUIRED|WAIVED|ALTERNATIVE_ACCEPTED|NOT_SPECIFIED`. WAIVED (and legacy NOT_REQUIRED) also matches ALTERNATIVE_ACCEPTED, matching “IELTS not required”.
- `deadlineWindow=closingSoon|next3Months|rolling|open`. Closing soon is today through 30 days ahead; next3Months is three calendar months, clamped at month end. UTC dates are used. Old `closing-soon`/`next-3-months` aliases work. All public discovery hides expired items even without a window; null deadlines remain unknown, not rolling.
- `q` searches English lexemes using `websearch_to_tsquery`; `sort=relevance|deadline|newest` defaults to relevance with q, newest otherwise. `page` and `limit` (max100) return total count. Public routes only expose PUBLISHED records; admin list accepts status.

`GET /scholarships/:slug/related` returns active scholarships sharing country or degree. `POST /scholarships/:slug/events` accepts `{ "type": "VIEW" }` or OUTBOUND_CLICK without cookies and has a separate rate limit. Only a coarse trusted country header is persisted; no IP, cookie, user or fingerprint is stored in ScholarshipEvent. Request logging is separate and redacted.

`GET /sitemap-data` returns `{ scholarships, countries, degrees, africa, robots }`. Detail records include slug/updatedAt; countries and degrees enumerate active non-sample collections. `/meta/filters` accepts the same discovery inputs and ignores pagination/sort for counts. API and web detail return 404 for missing/unpublished items, 200 during the closed grace period and 410 beyond it.

All browser mutations require an allowed Origin, including login/logout. CLI/API clients must set `Origin: <WEB_URL>` for admin writes. Job calls use only X-Cron-Secret and do not use cookies. Editors may save and submit only their own unpublished drafts; publishing, settings, moderation and permanent deletion require ADMIN. JWTs expire after 30 minutes; logout clears the current cookie. Staff status and sessionVersion are checked on every authenticated API request; suspension, revocation and password changes invalidate previous tokens.

## Supabase transaction pooler compatibility

Prisma 6 connections through Supavisor on port 6543 must use `pgbouncer=true`; otherwise concurrent requests can fail with PostgreSQL `42P05` (prepared statement already exists), including the admin dashboard after login. The shared API Prisma client now recognizes Supabase transaction-pooler hosts and supplies that option plus a default `connection_limit=5`. Explicit connection limits are preserved. Direct/session/local/other-provider URLs and DIRECT_URL are unchanged. The seed and admin CLI use the same client. Keep these parameters in deployed DATABASE_URL values as shown in the environment example.

## Banner storage

Create a **public** Supabase Storage bucket named `scholarship-banners`, restricted to 5 MB and JPEG/PNG/WebP. Set SUPABASE_URL and SUPABASE_SERVICE_KEY only on API; put SUPABASE_URL on web for the `next/image` allowlist. Keep anonymous uploads disabled. Server-only service key uploads re-encoded WebP with random names. Application tables have RLS enabled without anon/authenticated policies; use a trusted PostgreSQL connection with sufficient database privileges for Prisma. Supabase Auth and Data API are unused.

## Checks

The web scripts explicitly select the supported webpack bundler because Turbopack worker port binding is blocked in this managed local environment. The framework remains Next.js 16.4.6 App Router.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm check:size
pnpm exec playwright install chromium
pnpm test:e2e
```

For the real publishing browser test, start API against a migrated database, create a dedicated test admin and provide E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD in your shell. That test creates/publishes/edits/deletes a sample; public smoke tests also require the sample-seeded test API/database. `BASE_URL` can select an already running web server; `PLAYWRIGHT_CHROME_PATH` optionally points at installed Chrome. Never target a production account/database with test credentials. See `VERIFICATION.md` for the checks actually run in this workspace.

Optional test-only environment variables: `TEST_DATABASE_URL` enables the real Prisma full-text/facet integration suite and must point at localhost; `E2E_DISCOVERY_FIXTURES=true` enables closed/expired fixture tests; `CHECK_SIZE_DETAIL_SLUG` selects a published detail to measure; `CHECK_SIZE_BROWSER_PATH` (or PLAYWRIGHT_CHROME_PATH) selects installed Chromium/Chrome. The size gate otherwise uses Playwright Chromium or installed macOS Chrome. It uses the configured database read-only and requires pending migrations to be applied and a published record to exist. Production credentials/env variables have not changed. Because content/images affect transfer, rerun sizing against representative listings before release.

## Deploy

**Supabase:** create a project, put pooled URL (transaction pooler, `pgbouncer=true`) in DATABASE_URL and direct/session URL in DIRECT_URL; run `pnpm db:deploy` from a trusted terminal. Create the Storage bucket above. Do not grant browser access to database tables. Seed only isolated staging/local environments.

**Render:** create a Blueprint from `render.yaml` using the repo root Dockerfile. Configure DATABASE_URL, DIRECT_URL, WEB_URL, CORS_ORIGINS (comma-separated exact trusted web origins), Storage credentials and shared secrets. Generated Render secrets must be copied securely into matching Vercel variables; do not log them. Apply migrations via `pnpm db:deploy` from a trusted terminal or a migration job before deploying the API (free hosting may not support pre-deploy commands). Set TRUST_PROXY_HOPS to the actual trusted reverse-proxy count; Blueprint uses 1 for Render. Health path `/health`. The image keeps build dependencies for simplicity; production pruning can follow later.

**Vercel:** import repository, select Next.js and Root Directory `apps/web`, enable access to workspace files outside Root Directory, use install `pnpm install --frozen-lockfile`, build `pnpm --filter @scholara/shared build && pnpm --filter @scholara/web build`, output `.next`. Configure API_URL as the Render origin, WEB_URL as the canonical HTTPS web origin, ADMIN_JWT_SECRET / REVALIDATE_SECRET matching the API, and SUPABASE_URL for images. Restrict preview origins; never wildcard credentialed CORS. No secrets have a NEXT_PUBLIC_ prefix. Prefer Vercel for App Router; Cloudflare needs an appropriate Next.js server adapter rather than a static Pages export.

**Cron:** the six-hour Phase 3 schedule is present but gated off until SCHOLARA_JOBS_ENABLED=true. Set SCHOLARA_API_URL and SCHOLARA_CRON_SECRET as above. Deadline emails remain excluded until Phase 4.

## Assumptions and boundaries

- Phases 1–3 are implemented. Resend delivery, student accounts/bookmarks/resources and production deployment remain later work. Live provider quota/model access depends on configured API keys.
- Unknown facts remain null/unspecified; manual admins enter authoritative data. Links remain unverified until a successful Phase 3 checker updates them.
- Manual posting uses complete-object PUT. Deduplication prefers explicit intake year, with deadline-year/rolling fallback; pipeline fuzzy matching is conservative and bounded.
- Markdown renders on the server with raw HTML skipped and inline images disallowed. Closed details retain a 30-day reference period before HTTP 410.
- The enforced page budget is 500,000 bytes per measured page; server-rendered filters and Markdown add no public client libraries. Representative mobile pages are measured in VERIFICATION.md; broader device/network audits remain ongoing quality work.
- Sample award descriptions and financial data are fictional, never real recommendations.

## Next: Phase 4

Student accounts, bookmarks and checklist sync, idempotent deadline emails, resource hub and approved sharing hooks. These features are not implemented in Phase 3.

## Staff access update — 6 December 2026

Apply the additive staff migration before starting this version:

```sh
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:deploy
pnpm dev
```

Restart both apps after migration and sign in again; old cookies are invalidated. Existing admins keep their roles and active status. No reset or reseed is needed. Migration `20261206010000_staff_rbac` adds staff status/session fields, scholarship authorship, FAQs (with the existing public FAQ content) and private contact inquiries. It was tested on isolated localhost PostgreSQL; apply it to your Supabase database using the configured migration connection. No new environment variables are required.

Admins can use `/admin/team` to add named Editors with a temporary password, suspend/activate them, reset passwords or permanently revoke access. Share temporary passwords securely; this implementation does not send invitation emails. First login requires replacing that password and signing in again. Suspension, revocation, resets and password changes invalidate previous sessions. Revoked accounts remain for attribution and cannot be reactivated from Team. The admin CLI remains the way to provision an ADMIN.

Editors can post new scholarships, save their own drafts and submit them as **Pending Admin Verification**. They cannot publish, delete, verify links, edit approved records or access other staff's submissions, settings, moderation, analytics, ingestion, Team, FAQs or inquiries. UI restrictions are backed by API and database ownership guards. Admins see **Posted by** attribution; older records remain unattributed. Staff metadata is excluded from public scholarship responses.

`/admin/faqs` manages ordered draft/published FAQ entries; `/admin/inquiries` reads and resolves messages submitted through Contact. Messages are stored privately, not emailed. Public submission has Origin checks and a dedicated rate limit. Login shows explicit credential/network/rate-limit feedback, a loading indicator and password visibility control.

The public AI assistant was approved after this step and is documented below. Student accounts, emails and the original Phase 4 features remain separate future work.

## Ask Scholara AI — Step 4

The public pages now have a Deep Forest Green / Lime launcher and a small chat drawer loaded only when opened. Try **How do you verify listings?**, **Show scholarships open worldwide**, or **What costs are covered?** You can also ask for combinations such as “Master’s scholarships worldwide without IELTS for Nigerian students” or name a scholarship to check its costs. The drawer shows interpreted filters, recorded information and links to the source listing/FAQ. It does not determine admission eligibility or invent unknown costs.

The existing API-only `GEMINI_API_KEY` enables natural-language interpretation; `GROQ_API_KEY` is the fallback, with `LLM_PROVIDER=groq` selecting Groq directly. Existing GEMINI_MODEL/GROQ_MODEL configuration applies. Restart the API after changing keys. No new environment variables, dependencies or database migration are needed for the assistant. Apply any earlier pending migrations normally with `pnpm db:deploy`; no reseed or reset.

The model returns validated search intent/criteria only. Displayed answers are assembled from up to three active, published, non-sample scholarships or relevant published FAQ entries. Worldwide, nationality, region, degree, funding, English and deadline filters reuse the directory logic (IELTS waived includes accepted alternatives). No arbitrary model-generated answer text or URLs are rendered. Preview-only databases correctly return no real scholarship matches. A clearly labelled **Basic mode** handles the exact three starter questions when providers are unavailable; other questions link to manual search rather than dropping their constraints.

`POST /api/v1/assistant` takes `{ "message": "...", "previousQuestions": [] }`; question length is 800 characters, with at most three previous questions. Trusted Origin and rate limits apply (8 requests per 15 minutes per client, two concurrent assistant requests, 60 interpretation attempts/hour per API process). In-memory limits reset on restart and are per-instance. Requests have bounded provider timeouts. The client sends no cookies, and the endpoint sets no cookies. Chat stays in page memory and is cleared when closed, cleared manually or refreshed. It is not saved to localStorage or the database. Gemini/Groq process questions when used; the drawer and Privacy Policy disclose this. Private inquiries, staff records and unpublished scholarships are never context.

The structured transport follows the provider contracts: [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output), [Groq structured output](https://console.groq.com/docs/structured-outputs). See VERIFICATION.md for local test evidence and the live-provider verification limit. Original Phase 4 student accounts, bookmarks and emails remain future work.

## Private portals and .env account setup

Open **`/admin/login`** for Admin access and **`/staff/login`** for staff access (for example, `http://localhost:3000/staff/login`). Neither link appears in the public header, mobile menu or footer. Both pages are noindex, and robots.txt excludes `/admin` and `/staff`. The public shell no longer contains telephone numbers or WhatsApp links; direct telephone/WhatsApp support remains on Contact and Privacy pages.

Fill these fields in **`apps/api/.env`**, which is ignored by Git. Use different email addresses and different passwords of 12–256 characters. Quote passwords in dotenv syntax when they contain `#` or spaces. Never put account passwords in `apps/web/.env.local` or NEXT_PUBLIC variables.

```dotenv
ADMIN_NAME=Administrator
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD="your-chosen-admin-password"
DEMO_STAFF_NAME=Demo Editor
DEMO_STAFF_EMAIL=your-demo-editor@example.com
DEMO_STAFF_PASSWORD="a-different-temporary-password"
```

From the repository root, after applying any pending earlier migrations:

```sh
pnpm db:generate
pnpm db:deploy
pnpm accounts:setup
pnpm dev
```

`accounts:setup` explicitly creates missing accounts with argon2id hashes. The demo staff fields are optional as a pair; leave both blank to create only the Admin. The demo account is a restricted EDITOR and must choose a private password at first sign-in. This command is never run on server startup and normal reruns leave existing passwords and access status unchanged. It refuses role conflicts instead of promoting an existing Editor.

If you already have an active Admin with the configured ADMIN_EMAIL and want to set its password to ADMIN_PASSWORD, run this explicit command:

```sh
pnpm accounts:setup --reset-admin-password
```

That resets only the configured active ADMIN and invalidates its previous sessions. It never resets an existing Editor password, restores suspended/revoked access or changes account roles. Bootstrap passwords can be removed from .env after setup; runtime sign-in uses the stored password hash, not .env. Changing .env alone does not change an existing login password.

Admins manage normal staff from **Team & Staff**: enter a name, email and custom temporary password, then privately share the `/staff/login` link. First sign-in forces password replacement and a fresh sign-in through the staff page. The chosen replacement is never returned to an Admin or copied into .env. Admins can suspend, activate, permanently revoke or issue a new temporary password; resets again force replacement, and suspension/revocation invalidates existing sessions. No new migration or runtime environment variables are required for these portal changes; the six setup fields are used only by the CLI.

## Login troubleshooting and LAN development

Login now has a native POST fallback through `/auth/login` as well as the enhanced client handler. Invalid credentials return an accessible inline alert; passwords are never submitted as URL parameters, and legacy credential query strings are removed from private login URLs. Show/Hide is enabled after hydration. Native form login still works when JavaScript is disabled. Origin checks, API login rate limits and first-party HTTP-only cookies remain enforced.

For another local browser address, explicitly configure **both** sides, then restart `pnpm dev`:

```dotenv
# apps/web/.env.local (exact extra local origins; development only)
DEV_ALLOWED_ORIGINS=http://172.20.10.2:3000
# apps/api/.env (preserve all intended trusted origins)
CORS_ORIGINS=http://localhost:3000,http://172.20.10.2:3000
```

The web converts DEV_ALLOWED_ORIGINS to the Next.js hostname allowlist for dev bundles/HMR; the API keeps exact scheme/host/port checks. Production native login accepts only WEB_URL. No wildcard credentialed origins. Use your current LAN address if it changes. See [Next.js allowedDevOrigins](https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins).

Development webpack output now uses `.next-dev`, separated from production `.next`; isolated test builds still honor SCHOLARA_DIST_DIR. This prevents production builds from replacing active dev bundles. Private login pages use a same-origin referrer policy so native form POST retains the verifiable Origin required by CSRF protection. Do not change it to no-referrer without testing native login.

If account setup fails because AdminUser fields are missing, apply the committed migrations with `pnpm db:deploy` before `pnpm accounts:setup --reset-admin-password`. That reset explicitly applies the configured ADMIN_PASSWORD to the existing active ADMIN. It never resets an existing Editor's chosen password. Stored hashes, not runtime .env comparison, remain the only login credential source.

## Brand files, editable footer and scholarship photos — 10 December 2026

The supplied files in `apps/web/public/brand` now provide the public/private logo, dark-footer logo, favicon, Apple icon, manifest icons and default sharing image. `apps/web/public/favicon.ico` is the browser fallback. Keep `.DS_Store` out of commits. Footer wording is in **`apps/web/src/content/site-copy.ts`**; edit its strings, save and refresh. Footer layout/navigation lives in `apps/web/src/components/public-shell.tsx`.

The Admin/Editor scholarship form places photo upload before the summary, previews the uploaded image, and stores it through the existing Supabase ImageStorage interface (JPEG/PNG/WebP, 5 MB; re-encoded to WebP). Public cards/details display that photo above the explanation. Listings without photos use a clearly labelled, lightweight illustration rather than a fabricated campus photograph. AI discovery imports an explicit source OpenGraph/Twitter image via the guarded public fetcher and the same Storage pipeline when available. An unavailable/invalid image leaves the illustration fallback; reviewers can upload a replacement.

### Shared AI review

`/admin/recommendations` is available to active Admins and Editors. Newly discovered AI candidates are stored privately in AiDraft, retaining nullable facts and source/confidence. Reviewers complete required fields from the official provider, leave optional unknowns blank, upload/check the photo and explicitly confirm approval. A transaction claims the pending draft and creates the published Scholarship once. A second reviewer receives 409 and the draft leaves both queues; lists refresh every 15 seconds. Rejection archives it. Legacy complete AI pending scholarships use the same shared queue. Editors still cannot publish manual submissions or forge AI provenance through manual CRUD. Admin retains access to published records for normal management.

New API routes: GET `/admin/ai-drafts`, GET `/admin/ai-drafts/:id`, POST `/admin/ai-drafts/:id/approve` with `{ scholarship, reviewConfirmed: true }`, POST `/admin/ai-drafts/:id/reject`; GET `/admin/recommendations`, GET `/admin/recommendations/status`, GET `/admin/recommendations/:id`, PUT `/admin/recommendations/:id/banner`, POST `/admin/recommendations/:id/approve|reject`. Auth, forced password change, Origin and schema validation apply. Automatic AI publication is disabled even if an old autoPublish setting was true. No student accounts or email delivery were added.

Apply additive migration `20261210010000_ai_review_drafts` with `pnpm db:generate && pnpm db:deploy`, then restart the apps. It creates only the private, RLS-protected AiDraft staging table/indexes; no reset or reseed. This migration has already been applied to the connected Supabase database in this workspace. No new environment variables.

### Actual AI/discovery setup

Gemini authentication and structured generation were verified with the configured API key. Gemini rejected the previous deeply constrained extraction schema; the provider wire schema now omits expensive length/pattern bounds while the full Zod schema and source-evidence checks still validate the response locally. The public assistant was also verified through the running API in AI mode. Groq's saved fallback key returned 401 invalid_api_key and must be replaced if fallback is desired. Obtain keys from [Google AI Studio](https://aistudio.google.com/apikey) or [Groq Console](https://console.groq.com/keys); store them only as GEMINI_API_KEY/GROQ_API_KEY in `apps/api/.env`, then restart the API. A separate agent account/API is not required: the assistant uses the provider to interpret questions and grounded database/FAQ retrieval to answer safely.

The six user-supplied sources are registered and enabled: Bright Scholarship, MK Scholars, Full Scholarships, Fully Scholarships, Chevening and Scholarship Roar. Aggregators provide leads, not proof that their own URL is the official application portal. Robots/network/validation failures are recorded in run history. Two genuine private AI drafts were created in the first successful staged scan; none was automatically published.

Use **Ingestion → Run discovery now** for local scans (Admin only, once/minute, database lock, two-minute network budget). For unattended six-hour scans, deploy the API to a publicly reachable host and configure the existing GitHub Actions workflow's SCHOLARA_API_URL, SCHOLARA_CRON_SECRET and SCHOLARA_JOBS_ENABLED. Local `pnpm dev` has no in-process scheduler and GitHub cannot reach your localhost. Hosted schedules were not enabled as part of this change.

## Simpler posting and scholarship email subscriptions — 10 December 2026

The campus animation was removed at the user’s request. The homepage starts with its search hero immediately after the header.

Admin and Editor forms now use independent degree checkboxes, **Select all levels** and **Clear levels**. All supported levels can be selected together. Coverage, student-paid costs and document instructions are written in **one combined text box**, with ordinary headings and line breaks. Existing records keep their structured cost lists and interactive checklists until edited. The editor converts those existing facts to readable text; unchanged legacy arrays are preserved, while edited combined notes replace stale arrays. The public detail and inquiry assistant display the combined notes without inventing structured costs or document requirements.

The homepage always requests **eight results per page**, even when a URL supplies another limit. Numbered pages and See more preserve active filters. The main `/scholarships` directory retains its existing page size.

### Apply the additive migration

```sh
pnpm db:generate
pnpm db:deploy
pnpm dev
```

Migration `20261210020000_newsletter_application_notes` adds `Scholarship.applicationDetails` and three private RLS-enabled newsletter tables: subscribers, publication markers and delivery outbox. Existing scholarships and accounts are preserved. Runtime database access remains Prisma-only. A SECURITY INVOKER trigger atomically queues notifications on a new publication across manual, bulk moderation and AI approval paths. Already-published edits do not send alerts, and a unique publication marker prevents later republishing from duplicating them. Samples, expired posts and drafts never generate notifications. Explicit UTC defaults prevent timezone-dependent queue delays. Apply the migration before restarting this version. It has been tested on disposable native PostgreSQL; applying it to the connected Supabase database awaits user approval after automatic approval review rejected the remote mutation. No reseed is needed.

### Local subscription preview — no real email keys needed

After 60 seconds of visible public browsing, a small subscription dialog asks for full name, email and explicit permission to receive new scholarship posts. Elapsed time survives public-page navigation in the current tab. Background-tab time is excluded; existing dialogs are not interrupted. Dismissal suppresses the invitation for seven days. The footer’s **Scholarship emails** button reopens it at any time. Browser storage contains timing/preferences only, never the entered name or email.

In `apps/api/.env`:

```dotenv
EMAIL_DELIVERY=auto
# Leave these empty until deployment:
RESEND_API_KEY=
EMAIL_FROM=
WEB_URL=http://localhost:3000
```

- `auto`: local development/test without both email settings uses the **dry-run provider**. The API console prints `DRY RUN — no email sent` with the recipient, subject and HTML, including a confirmation link. Open that link and click Confirm my subscription to activate the test subscriber. New real publications then print notification previews. Sample listings never trigger them. These preview logs deliberately contain the test contact and links; use synthetic addresses and keep logs private.
- `dry-run`: explicitly force console previews. Nothing is sent externally. Completed preview deliveries are marked DRY_RUN and are not replayed when switching to Resend.
- `resend`: require both `RESEND_API_KEY` and `EMAIL_FROM`; configuration fails clearly if either is missing.
- `off`: disable new subscriptions and pause dispatch.
- In production, `auto` without both settings disables subscriptions rather than logging visitor emails. Once both are configured, `auto` selects Resend. Use an email-only sender address on a verified domain and a public HTTPS `WEB_URL`. Restart the API after changing env settings. Keys remain API-only. Render env placeholders are included.

Subscribers must confirm their email before receiving newly published posts. Confirmation expires after 24 hours; the form’s resend cooldown is 15 minutes. Every email has an unsubscribe link. Confirmation and unsubscribe pages are noindex and require an explicit POST button; merely opening an email link does not change subscription state. Names and scholarship text are escaped in email HTML, public endpoints are Origin-checked and rate-limited, and subscriber information is never exposed through public listing/event endpoints. No student accounts, bookmarks or deadline reminders were added.

Publication requests immediately attempt a bounded delivery batch (up to 50 messages / roughly 45 seconds). Persistent queued failures retry with exponential backoff. A DB lease prevents overlapping dispatch workers, and unique keys plus frozen message payloads keep retries consistent with [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys). Automatic retry stops after six failures or 23 hours, before the provider’s 24-hour deduplication window; failed rows remain available for operational review. Delivery cannot guarantee immediate inbox arrival during provider/network outages. Unsubscribed recipients and unpublished/expired/sample records are rechecked before each send. Subscribers receive only posts published after confirmation, with no old-post backfill.

The separate `.github/workflows/newsletter.yml` retries the outbox every five minutes, gated by the existing `SCHOLARA_JOBS_ENABLED`, `SCHOLARA_API_URL` and `SCHOLARA_CRON_SECRET` settings. It wakes `/health` then POSTs `/api/v1/jobs/newsletter-dispatch` with `X-Cron-Secret`. No hosted schedule was enabled and there is no in-process cron. Locally, pending mail can be retried through that same secret-protected endpoint. Live Resend delivery remains unverified until a verified sender and deployment URL exist.

Verification uses synthetic local accounts, disposable PostgreSQL, mocked provider requests and browser dry-run responses; no real keys are required. Historical mobile cold-transfer measurements before the animation was removed: homepage **422,527 B**; detail **268,873 B**, both under 500,000 B. `pnpm check:size` writes the exact report to ignored `artifacts/size-report.json`.

### Scholarship detail error during a pending migration

A newer Prisma client formerly selected `Scholarship.applicationDetails` even when that additive column was not yet deployed, causing HTTP 500 on detail pages while the discovery list still worked. Public scholarship lookups and related results now use parameterized Prisma raw reads of existing columns, normalizing missing combined notes to an empty string so legacy costs/documents remain visible. The assistant's public evidence projection also tolerates the absent column. No remote migration is needed to restore browsing. New combined-note writes and newsletter features still require applying the pending migration with `pnpm db:deploy` after approval; restart the API after applying schema changes to refresh prepared-query connections.

The legacy regression suite uses `LEGACY_DETAILS_DATABASE_URL` pointing only to a dedicated localhost database named `scholara_legacy_details`, with the committed migrations applied. It temporarily removes/restores the notes column in that disposable database and checks details, related eligibility, draft/expiry guards, assistant evidence and post-migration notes. This is a test-only variable, not new runtime configuration.

## Conversational scholarship assistant and official portal placement — 10 December 2026

The **Visit the official site** button now follows all scholarship information, documents and related listings. Verification status remains near the title. The button retains its original official URL, safe external-link attributes and consent-gated event tracking; sample listings still have no application button.

Ask Scholara AI now has two structured stages: interpret the question, then write a conversational answer from server-supplied evidence. Every new search runs against **all published, active, non-sample records**, returning up to three matching records plus the matching total. The model receives only bounded public summaries/descriptions, eligibility, English notes, costs, document requirements, relevant published FAQs and the public workflow guide in `apps/api/src/services/assistant-guide.ts`. It is retrieval, not permanent model training: new approved scholarships become searchable on the next request.

Greetings and thanks receive immediate, friendly **Scholara guide** responses. Search and site-help answers can be genuinely generated by Gemini/Groq rather than fixed templates. On a scholarship detail page, the current listing is included as an untrusted public reference so “this scholarship” has context. Follow-ups carry at most three public listing slugs alongside the previous questions; the server re-fetches each referenced record with the same public/expiry/sample guards. Browser-provided assistant prose is never treated as evidence. Generated source IDs must resolve to the server's supplied references; models cannot invent source URLs. Unknown requirements and amounts remain Not specified. Unsupported recommendation constraints trigger clarification instead of silently broadening the search. Source references allow opening the relevant listing or guidance page.

Existing API-only `GEMINI_API_KEY`, `GEMINI_MODEL`, `GROQ_API_KEY`, `GROQ_MODEL` and `LLM_PROVIDER` are reused. No new package, environment variable, database migration, model switch or hosted service was introduced. The turn has a 32-second deadline, 9-second provider attempts, at most one short retry for temporary 500/502/503/504 errors, two concurrent tasks and the existing per-client rate limits. Planning has a 16-second sub-budget. Invalid keys and quota rejections are not retried. Sixty model-planned turns per hour/process are allowed; planning and reply generation are separately bounded within each turn. Client timeout is 40 seconds.

**AI answer** is shown only for a validated generated reply. **Scholara guide** denotes a direct local response. **Basic mode** explicitly says AI replies are temporarily unavailable and uses recorded facts; an explicit first/second/third-listing follow-up can still show recorded documents, English requirements and deadlines during an outage. New search constraints are not inferred or discarded in basic mode.

Live verification confirmed a real Gemini-generated explanation of how Scholara works and where to apply, plus immediate greetings. Further live requests encountered intermittent Gemini 503/timeouts; the currently saved Groq key returned 401. One retry is now implemented, but working fallback authentication still requires replacing `GROQ_API_KEY` privately in `apps/api/.env` and restarting the API. Do not claim reliable live fallback until that succeeds. Alternate models were probed only in a private diagnostic process; the saved model configuration was preserved. Browser tests cover natural greetings, reference carry-over, sources, offline behavior and the bottom-positioned official portal button. No private data or transcripts were stored, no real emails were sent and no remote schema was changed.

### Recommendations page compatibility

The shared Admin/Editor recommendation queue tolerates the pending combined-notes column migration, just like public detail reads. Older saved AI extractions without `applicationDetails` are read with that fact explicitly unknown; all other facts and human approval inputs remain validated. This restores queue and review access without changing the remote schema or approving any listing. New provider output remains subject to the full extraction schema.

The assistant understands Kinyarwanda country-search questions such as “mwaba mufite buruse zo muri kenya?”. During an AI outage, this complete question still searches published listings and returns a Kinyarwanda result/no-result response with a directory link. This narrow fallback does not discard additional unsupported constraints or infer a student's nationality. AI-generated multilingual answers remain dependent on provider availability. The chat notice keeps a personal-information warning and privacy link without naming providers.

### Real listings versus local previews

GitHub stores the application source, not the scholarships in Supabase. Keep automated tests and fictional seed fixtures in source control; do not export database contents or private `.env` files. With API `NODE_ENV=production`, public search, facet counts and detail routes exclude `isSample=true`; staff access and development previews retain them. Sitemaps and AI evidence already exclude samples. Production demo seeding is blocked. No schema migration is needed for this behavior.

The existing `coodic-scholarshipc` test record was reclassified as a sample; `queen-elizabeth-commonwealth-scholarships-2027` is the sole current published non-sample record. This is not a permanent title allowlist: future genuine approved non-sample listings can appear normally. Starting the local API in development still displays clearly labelled samples.

The `/scholarships` heading includes a decorative graduation cap built from CSS 3D layers. Its eight-second motion has a keyboard-accessible pause checkbox and respects reduced-motion preferences. It adds no client JavaScript or animation dependency.

### Deep-green sunrise visual update

Public pages share a static CSS-only sunrise hero, with a shorter version on collections/details. The homepage keeps one search, its existing quick filters and URL-driven results. Cream body, white content cards and patterned deep-green footer use the current brand variables documented in AGENTS.md. The cap checkbox is removed; the cap alone gently floats/tilts in an eight-second CSS loop, respecting reduced-motion preferences; admin/staff pages stay neutral. Light color-scheme is explicit, and no packages, schema changes or new environment variables are required.

The design uses gradient layers with breakpoint-specific radii, no background images, fixed attachment, blur or backdrop-filter. Text remains above the gold glow; controls are solid white. Measured hero/footer text contrast is at least 6.04:1 / 8.05:1 at 390px and 1280px. Production compiled CSS changes by +4,199 B (+726 B gzipped); current cold transfer is 292,521 B homepage and 270,491 B detail. See [screenshots and verification notes](docs/screenshots/README.md) for all eight captures, exact CSS sizes and measurement limitations.
