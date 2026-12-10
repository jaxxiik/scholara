import {
  assistantPlanSchema,
  assistantResponseSchema,
  filterSchema,
  costItemSchema,
  countryName,
  type AssistantPlan,
  type AssistantRequest,
  type AssistantResponse,
} from '@scholara/shared';
import { assistantRepository as repo } from '../repositories/assistant';
import { assistantProvider } from '../providers/assistant';
import { AppError } from '../errors';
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
  if (text === 'how do you verify listings') return empty('VERIFICATION');
  if (text === 'show scholarships open worldwide')
    return { ...empty('SEARCH'), eligibilityScope: 'WORLDWIDE' };
  if (text === 'what costs are covered') return empty('COSTS');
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
  if (active >= 2)
    throw new AppError(503, 'The assistant is busy. Please try again shortly.');
  active++;
  try {
    let mode: AssistantResponse['mode'] = 'AI';
    let plan: AssistantPlan;
    try {
      plan = assistantPlanSchema.parse(
        await assistantProvider.interpret(input, AbortSignal.timeout(19000)),
      );
    } catch {
      mode = 'BASIC';
      plan = basicPlan(input.message);
    }
    const answer: string[] = [];
    const sources: AssistantResponse['sources'] = [];
    const hasCriteria = Object.entries(plan).some(
      ([k, v]) => k !== 'intent' && v !== null && v !== '',
    );
    if (plan.intent === 'SEARCH' || (plan.intent === 'COSTS' && hasCriteria)) {
      const fields = Object.fromEntries(
        Object.entries(plan).filter(
          ([k, v]) => k !== 'intent' && v !== null && v !== '',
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
      const listings = await repo.search(filters);
      if (!listings.length)
        answer.push(
          'No matching published listings are available right now. Preview samples are excluded. Try changing the filters; this does not mean no such scholarships exist elsewhere.',
        );
      for (const item of listings) {
        const english =
          item.englishRequirement === 'NOT_SPECIFIED'
            ? 'Not specified'
            : item.englishRequirement.replaceAll('_', ' ').toLowerCase();
        answer.push(
          `${item.title} — ${item.providerName}, ${countryName(item.hostCountry)}. English: ${english}.${item.englishNotes ? ' ' + item.englishNotes.slice(0, 500) : ''}\n${item.applicationDetails ? 'Coverage, costs & application documents: ' + item.applicationDetails.slice(0, 2000) : 'What is covered: ' + costs(item.coveredItems) + '\nWhat you pay out-of-pocket: ' + costs(item.outOfPocketItems)}\nConfirm current requirements and unknown costs on the official site linked from the listing.`,
        );
        sources.push({ title: item.title, href: '/scholarships/' + item.slug });
      }
      sources.push({ title: 'Open these search filters', href });
    } else if (plan.intent === 'USAGE') {
      answer.push(
        'Use Find Scholarships to combine nationality, host country, degree, funding, English and deadline filters. Each listing compares covered and out-of-pocket costs. Open the listing for its official portal and a document checklist saved in this browser.',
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
      for (const f of matches)
        answer.push(`${f.question}\n${f.answer.slice(0, 2000)}`);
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
          ? 'AI interpretation is temporarily unavailable. You can still use the three starter questions below or browse the directory filters.'
          : 'I can help with published scholarships, recorded costs, verification and using Scholara. Please ask a scholarship question or use a starter prompt.',
      );
      sources.push(
        { title: 'Find Scholarships', href: '/scholarships' },
        { title: 'Contact Scholara', href: '/contact' },
      );
    }
    return assistantResponseSchema.parse({ mode, answer, sources });
  } finally {
    active--;
  }
}
