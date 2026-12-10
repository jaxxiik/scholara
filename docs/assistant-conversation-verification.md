# Scholarship chat and official portal verification

Verified 10 December 2026.

The official portal button is now the final visible scholarship-information section. A real browser verified the button follows all content, retains its external-link attributes and is absent from the title section. Samples keep their no-application-button rule.

The assistant now plans a question, retrieves current public evidence and generates a structured conversational reply with server-validated source references. It answers greetings directly and retains bounded public listing references for follow-ups. On a detail page, “this scholarship” uses the current slug, which is re-read with published/non-sample/expiry guards. Counts and matching records come from the same public predicates. A model cannot provide SQL, source URLs or private records. Unknown costs/requirements are explicit and unsupported recommendation criteria prompt clarification.

Checks completed:

- `pnpm lint`, `pnpm typecheck` and production webpack build pass.
- Vitest: **239 passing tests across 37 files**, including real disposable PostgreSQL tests for public retrieval, count accuracy, private/draft/expired exclusion and pre-migration schema compatibility.
- Playwright: **5 passing assistant/portal checks**, covering greetings, cited answers, follow-up references, current-page context, clearing, mobile/offline/rate-limit behavior and final button position.
- Cold mobile transfer: homepage **295,430 bytes**, detail **268,789 bytes**, both below 500,000 bytes. The detail measurement uses a seeded sample, so its intentionally hidden application button is separately covered by the non-sample browser fixture.
- Live Gemini produced a genuine conversational site-help reply explaining the directory and official application portal. Greetings returned immediate GUIDE mode.
- Subsequent live scholarship questions hit Gemini 503s/timeouts. Recorded search results/counts remained available in labelled BASIC mode. The saved Groq fallback key returned 401; replacement was requested privately through the user input question. Reliable generative fallback remains unverified until a working key is supplied or Gemini recovers. No API key was printed or changed.
- One bounded retry for server-side outages is tested; invalid-key/quota failures are not retried. Source validation and invalid-reference fallback are tested with mocked model responses.

The browser used a clearly synthetic, non-sample-flag fixture only in disposable localhost PostgreSQL to exercise the official-portal guard. The fixture was removed after verification. Tests disabled outbound email and model keys. The user's connected Supabase schema, published records and stored credentials were not modified. Diagnostic alternate-model probes ran in a private process only; saved model selection is preserved.
