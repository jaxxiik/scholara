import {
  assistantPlanSchema,
  assistantResponseSchema,
  assistantReplySchema,
  filterSchema,
  costItemSchema,
  documentSchema,
  countryName,
  countries,
  type AssistantPlan,
  type AssistantRequest,
  type AssistantResponse,
} from '@scholara/shared';
import { assistantRepository as repo } from '../repositories/assistant';
import { assistantProvider } from '../providers/assistant';
import { AppError } from '../errors';
import { assistantGuide, type AssistantEvidence } from './assistant-guide';
const empty = (intent: AssistantPlan['intent']): AssistantPlan =>
  assistantPlanSchema.parse(
    Object.fromEntries(
      Object.keys(assistantPlanSchema.shape).map((k) => [
        k,
        k === 'intent' ? intent : null,
      ]),
    ),
  );
// Deliberately narrow offline mode: never silently discard an unknown constraint.
export function basicPlan(message: string): AssistantPlan {
  const text = message
    .trim()
    .toLowerCase()
    .replace(/[?.!]+$/, '');
  // Whole-question matching only: never drop extra degree, IELTS or nationality
  // constraints during a provider outage. A location is not a nationality.
  const host = text.match(
    /^(?:mwaba mufite|mufite|hari) buruse (?:zo |ziri )?muri ([\p{L} .'-]+)$/u,
  )?.[1];
  const country =
    host && countries.find((entry) => entry.name.toLowerCase() === host);
  if (country) return { ...empty('SEARCH'), hostCountry: country.code };
  if (text === 'how do you verify listings') return empty('VERIFICATION');
  if (text === 'show scholarships open worldwide')
    return { ...empty('SEARCH'), eligibilityScope: 'WORLDWIDE' };
  if (text === 'what costs are covered') return empty('COSTS');
  if (
    [
      'how does scholara work',
      'how do i apply',
      'where do i apply',
      'how do i use the website',
    ].includes(text)
  )
    return empty('USAGE');
  if (
    [
      'which current scholarships are published on scholara',
      'show current scholarships',
      'what scholarships are available',
      'list scholarships',
      'how many scholarships are available',
    ].includes(text)
  )
    return empty('SEARCH');
  return empty('OTHER');
}
function costs(value: unknown) {
  if (!Array.isArray(value) || !value.length)
    return 'Not specified — check the official site.';
  return value
    .slice(0, 8)
    .map((v) => {
      const parsed = costItemSchema.safeParse(v);
      if (!parsed.success) return 'Not specified — check the official site.';
      const item = parsed.data;
      const amount =
        item.amount == null
          ? 'Not specified'
          : item.currency
            ? `${item.currency} ${new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(item.amount)}`
            : `${item.amount} (currency not specified)`;
      return `${item.label}: ${amount}`;
    })
    .join('; ')
    .slice(0, 1200);
}

function documents(value: unknown) {
  if (!Array.isArray(value) || !value.length)
    return 'Not specified — check the official site.';
  return (
    value
      .slice(0, 12)
      .flatMap((entry) => {
        const doc = documentSchema.safeParse(entry);
        return doc.success
          ? [
              `${doc.data.label} (${doc.data.required ? 'required' : 'optional'})${doc.data.notes ? ': ' + doc.data.notes.slice(0, 200) : ''}`,
            ]
          : [];
      })
      .join('; ') || 'Not specified — check the official site.'
  );
}
function evidenceCosts(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 6).flatMap((entry) => {
    const item = costItemSchema.safeParse(entry);
    return item.success
      ? [{ ...item.data, notes: item.data.notes?.slice(0, 200) }]
      : [];
  });
}

function faqRank(question: string, message: string) {
  const words = new Set(message.toLowerCase().match(/[a-z]{3,}/g) ?? []);
  return (question.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(
    (w) =>
      words.has(w) &&
      ![
        'the',
        'how',
        'does',
        'what',
        'are',
        'can',
        'scholarships',
        'scholara',
      ].includes(w),
  ).length;
}
let active = 0;
export async function askAssistant(
  input: AssistantRequest,
): Promise<AssistantResponse> {
  const greeting = input.message
    .trim()
    .toLowerCase()
    .replace(/[!.?]+$/, '');
  if (
    /^(hello|hi|hey|good morning|good afternoon|good evening|merhaba|selam)$/.test(
      greeting,
    )
  )
    return assistantResponseSchema.parse({
      mode: 'GUIDE',
      answer: [
        'Hi! I’m Scholara’s scholarship guide. I can help you find current scholarships, understand eligibility and costs, or use the website. What would you like to study, and where?',
      ],
      sources: [{ title: 'Find Scholarships', href: '/scholarships' }],
    });
  if (/^(thanks|thank you|thank you very much)$/.test(greeting))
    return assistantResponseSchema.parse({
      mode: 'GUIDE',
      answer: [
        'You’re welcome! If you have another question about a scholarship or how Scholara works, I’m here to help.',
      ],
      sources: [{ title: 'Find Scholarships', href: '/scholarships' }],
    });
  if (active >= 2)
    throw new AppError(503, 'The assistant is busy. Please try again shortly.');
  active++;
  try {
    const kinyarwanda =
      /\b(buruse|mwaramutse|muraho|murakoze|mwaba|mufite)\b/i.test(
        input.message,
      );
    const signal = AbortSignal.timeout(32000);
    let mode: AssistantResponse['mode'] = 'AI';
    let plan: AssistantPlan;
    try {
      plan = assistantPlanSchema.parse(
        await assistantProvider.interpret(
          input,
          AbortSignal.any([signal, AbortSignal.timeout(16000)]),
        ),
      );
    } catch {
      mode = 'BASIC';
      plan = basicPlan(input.message);
      const ordinal = input.message
        .toLowerCase()
        .match(
          /\b(first|second|third|1st|2nd|3rd)\b(?=\s+(?:one|scholarship|award)\b|\s*[?.!]*$)/,
        )?.[1];
      const detailQuestion =
        /\b(documents?|requirements?|ielts|english|deadline|apply|eligibility|costs?|covered|fees?)\b/i.test(
          input.message,
        );
      if (
        detailQuestion &&
        input.previousScholarshipSlugs?.length &&
        (ordinal ||
          (input.previousScholarshipSlugs.length === 1 &&
            /\b(it|its|this|that)\b/i.test(input.message)))
      ) {
        const position =
          ordinal && ['second', '2nd'].includes(ordinal)
            ? 2
            : ordinal && ['third', '3rd'].includes(ordinal)
              ? 3
              : 1;
        plan = { ...empty('SEARCH'), selectedResult: position };
      }
    }
    const exactPlan = basicPlan(input.message);
    if (exactPlan.intent === 'SEARCH' && plan.intent !== 'SEARCH')
      plan = exactPlan;
    const evidence: AssistantEvidence[] = assistantGuide.map((entry) => ({
      ...entry,
    }));
    if (plan.unhandledCriteria?.length)
      return assistantResponseSchema.parse({
        mode: 'GUIDE',
        answer: [
          `I can’t reliably filter every part of that request yet: ${plan.unhandledCriteria.join('; ')}. Could you name a specific country or scholarship? I can then check its recorded eligibility and costs with you.`,
        ],
        sources: [{ title: 'Find Scholarships', href: '/scholarships' }],
      });
    evidence[0].text +=
      ' Current UTC date: ' + new Date().toISOString().slice(0, 10) + '.';
    const selectedSlug = plan.selectedResult
      ? input.previousScholarshipSlugs?.[plan.selectedResult - 1]
      : undefined;
    if (plan.selectedResult && !selectedSlug)
      return assistantResponseSchema.parse({
        mode: 'GUIDE',
        answer: [
          'Which scholarship do you mean? Please give me its name so I can check the right listing.',
        ],
        sources: [{ title: 'Find Scholarships', href: '/scholarships' }],
      });
    const answer: string[] = [];
    const sources: AssistantResponse['sources'] = [];
    const hasCriteria = Object.entries(plan).some(
      ([k, v]) =>
        !['intent', 'selectedResult', 'unhandledCriteria'].includes(k) &&
        v != null &&
        v !== '',
    );
    if (
      selectedSlug ||
      plan.intent === 'SEARCH' ||
      (['COSTS', 'FAQ'].includes(plan.intent) && hasCriteria)
    ) {
      const fields = selectedSlug
        ? {}
        : Object.fromEntries(
            Object.entries(plan).filter(
              ([k, v]) =>
                !['intent', 'selectedResult', 'unhandledCriteria'].includes(
                  k,
                ) &&
                v != null &&
                v !== '',
            ),
          );
      const filters = filterSchema.parse({ ...fields, limit: 3 });
      const params = new URLSearchParams(
        Object.entries(fields).map(
          ([k, v]) => [k, String(v)] as [string, string],
        ),
      );
      const href =
        '/scholarships' + (params.size ? '?' + params.toString() : '');
      const labels = Object.entries(fields).map(([k, v]) => {
        const value =
          (k === 'hostCountry' || k === 'eligibleCountry') &&
          typeof v === 'string'
            ? countryName(v)
            : String(v).replaceAll('_', ' ').toLowerCase();
        return `${k.replace(/([A-Z])/g, ' $1').toLowerCase()}: ${value}`;
      });
      answer.push(
        labels.length
          ? 'Search interpreted as ' + labels.join(' · ') + '.'
          : 'Here are the latest open published listings.',
      );
      const listings = selectedSlug
        ? await repo.search(filterSchema.parse({}), selectedSlug)
        : await repo.search(filters);
      const total = selectedSlug ? listings.length : await repo.count(filters);
      evidence.push({
        id: 'D1',
        title: 'Open these search filters',
        href,
        text: JSON.stringify({
          criteria: fields,
          totalMatchingPublishedNonSample: total,
          displayed: listings.length,
          selectedPreviousListing: !!selectedSlug,
          noResults: !listings.length,
        }),
      });
      for (const [index, item] of listings.entries()) {
        evidence.push({
          id: 'L' + (index + 1),
          title: item.title,
          href: '/scholarships/' + item.slug,
          text: JSON.stringify({
            ...item,
            description: item.description?.slice(0, 1000),
            applicationDetails: item.applicationDetails?.slice(0, 2000),
            degreeLevels: item.degreeLevels?.slice(0, 6),
            fieldsOfStudy: item.fieldsOfStudy?.slice(0, 100),
            eligibleCountries: item.eligibleCountries?.slice(0, 250),
            excludedCountries: item.excludedCountries?.slice(0, 250),
            eligibleRegions: item.eligibleRegions?.slice(0, 7),
            englishNotes: item.englishNotes?.slice(0, 700),
            coveredItems: evidenceCosts(item.coveredItems),
            outOfPocketItems: evidenceCosts(item.outOfPocketItems),
            requiredDocuments: JSON.stringify(
              item.requiredDocuments ?? [],
            ).slice(0, 1500),
          }),
        });
      }
      if (listings.length)
        answer.push(
          `${total} matching published scholarship${total === 1 ? '' : 's'}; showing ${listings.length}.`,
        );
      if (!listings.length)
        answer.push(
          'No matching published listings are available right now. Preview samples are excluded. Try changing the filters; this does not mean no such scholarships exist elsewhere.',
        );
      for (const item of listings) {
        const english =
          item.englishRequirement === 'NOT_SPECIFIED'
            ? 'Not specified'
            : item.englishRequirement.replaceAll('_', ' ').toLowerCase();
        if (selectedSlug) {
          const facts: string[] = [];
          if (/documents?|requirements?/i.test(input.message))
            facts.push(
              'Application documents: ' + documents(item.requiredDocuments),
            );
          if (/english|ielts|requirements?/i.test(input.message))
            facts.push(
              'English requirement: ' +
                english +
                (item.englishNotes
                  ? '. ' + item.englishNotes.slice(0, 700)
                  : ''),
            );
          if (/deadline|closes|closing/i.test(input.message))
            facts.push(
              'Deadline: ' +
                (item.isRolling
                  ? 'Rolling applications — confirm on the official site.'
                  : item.deadline
                    ? new Date(item.deadline).toISOString().slice(0, 10)
                    : 'Not specified — check the official site.'),
            );
          if (/apply|application/i.test(input.message))
            facts.push(
              'Use the Visit the official site button below the listing information to reach the provider portal. Follow its current application instructions.',
            );
          if (facts.length) {
            answer.push(
              item.title +
                '\n' +
                facts.join('\n') +
                '\nConfirm current requirements on the official site.',
            );
            sources.push({
              title: item.title,
              href: '/scholarships/' + item.slug,
            });
            continue;
          }
        }
        answer.push(
          `${item.title} — ${item.providerName}, ${countryName(item.hostCountry)}. English: ${english}.${item.englishNotes ? ' ' + item.englishNotes.slice(0, 500) : ''}\n${item.applicationDetails ? 'Coverage, costs & application documents: ' + item.applicationDetails.slice(0, 2000) : 'What is covered: ' + costs(item.coveredItems) + '\nWhat you pay out-of-pocket: ' + costs(item.outOfPocketItems)}\nConfirm current requirements and unknown costs on the official site linked from the listing.`,
        );
        sources.push({ title: item.title, href: '/scholarships/' + item.slug });
      }
      sources.push({ title: 'Open these search filters', href });
    } else if (plan.intent === 'USAGE') {
      answer.push(
        'Use Find Scholarships to combine nationality, host country, degree, funding, English and deadline filters. Open a listing for its eligibility, coverage, costs and document instructions. The official-site button is below all the information; applications are completed on the provider’s portal.',
      );
      sources.push({ title: 'Find Scholarships', href: '/scholarships' });
    } else if (['VERIFICATION', 'COSTS', 'FAQ'].includes(plan.intent)) {
      const faqs = await repo.faqs();
      const query =
        plan.intent === 'VERIFICATION'
          ? 'verified link verification'
          : plan.intent === 'COSTS'
            ? 'fully funded pay costs covered'
            : input.message;
      const matches = faqs
        .map((f) => ({ ...f, rank: faqRank(f.question, query) }))
        .filter((f) => f.rank > 0)
        .sort((a, b) => b.rank - a.rank)
        .slice(0, 2);
      for (const [index, f] of matches.entries()) {
        answer.push(`${f.question}\n${f.answer.slice(0, 2000)}`);
        evidence.push({
          id: 'F' + (index + 1),
          title: 'Published FAQs',
          href: '/faq',
          text: f.question + '\n' + f.answer.slice(0, 2000),
        });
      }
      if (!matches.length)
        answer.push(
          'Not specified in the published FAQs. Please check How We Verify or contact the team for clarification.',
        );
      if (plan.intent === 'COSTS')
        answer.push(
          'Coverage varies by award. Name a scholarship to check its recorded covered and out-of-pocket costs. Unknown amounts are Not specified; confirm them on the official site.',
        );
      sources.push({ title: 'Published FAQs', href: '/faq' });
      if (plan.intent === 'VERIFICATION')
        sources.push({ title: 'How We Verify', href: '/how-we-verify' });
    } else {
      answer.push(
        mode === 'BASIC'
          ? kinyarwanda
            ? 'Ubufasha bwa AI ntibubonetse ubu. Ongera ugerageze, cyangwa ukoreshe urutonde rwa buruse n’akayunguruzo.'
            : 'AI interpretation is temporarily unavailable. You can still use the three starter questions below or browse the directory filters.'
          : 'I can help with published scholarships, recorded costs, verification and using Scholara. Please ask a scholarship question or use a starter prompt.',
      );
      sources.push(
        { title: 'Find Scholarships', href: '/scholarships' },
        { title: 'Contact Scholara', href: '/contact' },
      );
    }
    if (mode === 'AI') {
      try {
        const reply = assistantReplySchema.parse(
          await assistantProvider.compose(input, evidence, signal),
        );
        const used = reply.sourceIds.map((id) =>
          evidence.find((entry) => entry.id === id),
        );
        if (used.some((entry) => !entry))
          throw new Error('Unknown evidence reference');
        const cited = [
          ...new Map(
            used
              .filter((entry): entry is AssistantEvidence => !!entry)
              .map((entry) => [
                entry.href,
                { title: entry.title, href: entry.href },
              ]),
          ).values(),
        ];
        return assistantResponseSchema.parse({
          mode: 'AI',
          answer: reply.answer,
          sources: cited,
        });
      } catch {
        mode = 'BASIC';
      }
    }
    if (mode === 'BASIC' && kinyarwanda && plan.intent === 'SEARCH') {
      const listingSources = sources.filter((source) =>
        source.href.startsWith('/scholarships/'),
      );
      const country = plan.hostCountry ? countryName(plan.hostCountry) : null;
      return assistantResponseSchema.parse({
        mode,
        answer: [
          listingSources.length
            ? `Dore buruse ziboneka kuri Scholara${country ? ' muri ' + country : ''}. Fungura buri buruse urebe ibisabwa n’amakuru arambuye. Emeza amakuru ku rubuga rw’utanga buruse.`
            : `Nta buruse zihuye n’ubu bushakashatsi${country ? ' muri ' + country : ''} ziboneka kuri Scholara ubu. Ibi ntibivuze ko nta buruse zihari ahandi. Ongera ugerageze nyuma cyangwa uhindure akayunguruzo.`,
          ...listingSources.map((source) => source.title),
        ],
        sources,
      });
    }
    return assistantResponseSchema.parse({ mode, answer, sources });
  } finally {
    active--;
  }
}
