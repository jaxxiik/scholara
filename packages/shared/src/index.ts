import { z } from 'zod';
import { countryRegionMap, findCountry } from './geography';
export * from './geography';
export * from './previews';
export const degreeLevels = [
  'BACHELOR',
  'MASTER',
  'PHD',
  'POSTDOC',
  'FELLOWSHIP',
  'INTERNSHIP',
] as const;
export const statuses = [
  'DRAFT',
  'PENDING_REVIEW',
  'PUBLISHED',
  'ARCHIVED',
] as const;
export const isoCountry = z
  .string()
  .regex(/^[A-Z]{2}$/, 'Use ISO alpha-2 country codes')
  .refine((v) => countryRegionMap.has(v), 'Unknown ISO alpha-2 country');
export const safeUrl = z
  .string()
  .url()
  .max(2048)
  .refine(
    (v) => ['http:', 'https:'].includes(new URL(v).protocol),
    'HTTP(S) URL required',
  );
export const costItemSchema = z
  .object({
    category: z.enum([
      'TUITION',
      'STIPEND',
      'APPLICATION_FEE',
      'VISA',
      'HEALTH_INSURANCE',
      'FLIGHTS',
      'ACCOMMODATION',
      'OTHER',
    ]),
    label: z.string().min(1).max(200),
    amount: z.number().nonnegative().nullable().optional(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .nullable()
      .optional(),
    notes: z.string().max(2000).nullable().optional(),
  })
  .strict();
export const documentSchema = z
  .object({
    key: z
      .string()
      .regex(/^[a-z0-9_-]+$/)
      .max(80),
    label: z.string().min(1).max(200),
    required: z.boolean(),
    notes: z.string().max(2000).optional(),
  })
  .strict();
export const eligibilityScopes = [
  'UNSPECIFIED',
  'WORLDWIDE',
  'CONTINENTS',
  'COUNTRIES',
] as const;
export type EligibilityScope = (typeof eligibilityScopes)[number];
export const scholarshipFields = z
  .object({
    title: z.string().trim().min(5).max(250),
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(180),
    providerName: z.string().trim().min(2).max(200),
    providerType: z.enum([
      'UNIVERSITY',
      'GOVERNMENT',
      'FOUNDATION',
      'ORGANIZATION',
      'OTHER',
    ]),
    hostCountry: isoCountry,
    hostRegion: z.enum([
      'AFRICA',
      'EUROPE',
      'ASIA',
      'NORTH_AMERICA',
      'SOUTH_AMERICA',
      'OCEANIA',
      'GLOBAL',
    ]),
    degreeLevels: z.array(z.enum(degreeLevels)).min(1),
    fieldsOfStudy: z.array(z.string().min(1).max(100)).max(100).default([]),
    fundingType: z.enum(['FULL', 'PARTIAL', 'TUITION_ONLY', 'STIPEND_ONLY']),
    summary: z.string().min(10).max(600),
    description: z.string().min(20).max(100000),
    applicationDetails: z.string().trim().max(20000).default(''),
    coveredItems: z.array(costItemSchema).max(50).default([]),
    outOfPocketItems: z.array(costItemSchema).max(50).default([]),
    englishRequirement: z.enum([
      'REQUIRED',
      'WAIVED',
      'ALTERNATIVE_ACCEPTED',
      'NOT_SPECIFIED',
    ]),
    englishNotes: z.string().max(3000).nullable().default(null),
    minGpa: z.number().nonnegative().nullable().default(null),
    gpaScale: z.number().positive().nullable().default(null),
    maxAge: z.number().int().positive().max(120).nullable().default(null),
    minWorkExperienceYears: z
      .number()
      .nonnegative()
      .max(80)
      .nullable()
      .default(null),
    openToAfricanStudents: z.boolean().default(false),
    eligibleRegions: z
      .array(
        z.enum([
          'AFRICA',
          'EUROPE',
          'ASIA',
          'NORTH_AMERICA',
          'SOUTH_AMERICA',
          'OCEANIA',
          'GLOBAL',
        ]),
      )
      .default([]),
    eligibilityScope: z.enum(eligibilityScopes).default('UNSPECIFIED'),
    eligibleCountries: z.array(isoCountry).default([]),
    excludedCountries: z.array(isoCountry).default([]),
    deadline: z.string().datetime().nullable().default(null),
    isRolling: z.boolean().default(false),
    officialUrl: safeUrl,
    requiredDocuments: z.array(documentSchema).max(50).default([]),
    bannerImageUrl: safeUrl.nullable().default(null),
    tags: z.array(z.string().min(1).max(60)).max(40).default([]),
    status: z.enum(statuses).default('DRAFT'),
    source: z
      .enum(['MANUAL', 'AI_MAGIC_PASTE', 'AI_PIPELINE'])
      .default('MANUAL'),
    sourceUrl: safeUrl.nullable().default(null),
    aiConfidence: z.number().min(0).max(1).nullable().default(null),
    intakeYear: z.number().int().min(2000).max(2200).nullable().default(null),
    isSample: z.boolean().default(false),
  })
  .strict();
export const scholarshipInputSchema = scholarshipFields
  .superRefine((v, ctx) => {
    if (v.eligibilityScope === 'WORLDWIDE' && v.excludedCountries.length)
      ctx.addIssue({
        code: 'custom',
        path: ['excludedCountries'],
        message:
          'Worldwide listings cannot exclude nationalities. Choose a restricted eligibility scope.',
      });
    if (
      v.eligibilityScope === 'CONTINENTS' &&
      (!v.eligibleRegions.length || v.eligibleRegions.includes('GLOBAL'))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['eligibleRegions'],
        message: 'Choose one or more continents',
      });
    if (v.eligibilityScope === 'COUNTRIES' && !v.eligibleCountries.length)
      ctx.addIssue({
        code: 'custom',
        path: ['eligibleCountries'],
        message: 'Choose at least one eligible country',
      });
    if (v.isRolling && v.deadline)
      ctx.addIssue({
        code: 'custom',
        path: ['deadline'],
        message: 'Rolling awards cannot have a fixed deadline',
      });
    if (v.minGpa !== null && (v.gpaScale === null || v.minGpa > v.gpaScale))
      ctx.addIssue({
        code: 'custom',
        path: ['minGpa'],
        message: 'GPA must not exceed the supplied GPA scale',
      });
    if (
      new Set(v.requiredDocuments.map((d) => d.key)).size !==
      v.requiredDocuments.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['requiredDocuments'],
        message: 'Document keys must be unique',
      });
    if (v.eligibleCountries.some((c) => v.excludedCountries.includes(c)))
      ctx.addIssue({
        code: 'custom',
        path: ['excludedCountries'],
        message: 'Eligible and excluded countries overlap',
      });
  })
  .transform((v) => ({ ...v, ...normalizeEligibility(v) }));
export const loginSchema = z
  .object({
    email: z
      .string()
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(256),
  })
  .strict();
export const idSchema = z.string().cuid();
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(180);

const regionSchema = scholarshipFields.shape.hostRegion;
const countryFilter = z.preprocess(
  (v) => (typeof v === 'string' ? (findCountry(v)?.code ?? v) : v),
  isoCountry,
);
function multi<T extends z.ZodTypeAny>(schema: T) {
  return z
    .preprocess(
      (value) =>
        value === undefined || value === ''
          ? []
          : Array.isArray(value)
            ? value
            : typeof value === 'string'
              ? value.split(',')
              : value,
      z
        .array(schema)
        .max(50)
        .transform((values) => [...new Set(values)]),
    )
    .default([]);
}
export const filterSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    q: z.string().trim().max(200).optional(),
    status: z.enum(statuses).optional(),
    eligibleCountry: countryFilter.optional(),
    eligibleRegion: regionSchema.optional(),
    eligibilityScope: z
      .enum(['WORLDWIDE', 'CONTINENTS', 'COUNTRIES'])
      .optional(),
    nationality: countryFilter.optional(),
    region: regionSchema.optional(),
    degreeLevel: multi(z.enum(degreeLevels)),
    hostCountry: multi(countryFilter),
    fundingType: multi(scholarshipFields.shape.fundingType),
    englishRequirement: z
      .union([
        scholarshipFields.shape.englishRequirement,
        z.literal('NOT_REQUIRED'),
      ])
      .optional(),
    openToAfricanStudents: z
      .preprocess(
        (v) => (v === 'true' ? true : v === 'false' ? false : v),
        z.boolean(),
      )
      .optional(),
    deadlineWindow: z
      .preprocess(
        (v) =>
          v === 'closing-soon'
            ? 'closingSoon'
            : v === 'next-3-months'
              ? 'next3Months'
              : v,
        z.enum(['closingSoon', 'next3Months', 'rolling', 'open']),
      )
      .optional(),
    sort: z.enum(['newest', 'deadline', 'relevance']).optional(),
  })
  .strict()
  .transform((v) => ({
    ...v,
    eligibleCountry: v.eligibleCountry ?? v.nationality,
    eligibleRegion: v.eligibleRegion ?? v.region,
    sort: v.sort ?? (v.q ? 'relevance' : 'newest'),
  }));
export type FilterFacets = {
  hostCountries: { hostCountry: string; _count: number }[];
  fundingTypes: { fundingType: string; _count: number }[];
  englishRequirements: { englishRequirement: string; _count: number }[];
  degreeLevels: Record<string, number>;
};
export type SitemapData = {
  scholarships: {
    slug: string;
    updatedAt: string;
    hostCountry: string;
    degreeLevels: string[];
  }[];
  countries: string[];
  degrees: string[];
  africa: boolean;
  robots: { disallow: string[] };
};
export function utcDay(value: Date | string = new Date()) {
  const d = new Date(value);
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
}
export function daysUntil(
  deadline: Date | string,
  now: Date | string = new Date(),
) {
  return Math.round(
    (utcDay(deadline).getTime() - utcDay(now).getTime()) / 86400000,
  );
}
export function deadlineState(
  item: { isRolling: boolean; deadline: Date | string | null },
  now: Date | string = new Date(),
): 'rolling' | 'unknown' | 'open' | 'closed' | 'gone' {
  if (item.isRolling) return 'rolling';
  if (!item.deadline) return 'unknown';
  const days = daysUntil(item.deadline, now);
  return days >= 0 ? 'open' : days >= -30 ? 'closed' : 'gone';
}
export function deadlineRange(
  window: 'closingSoon' | 'next3Months',
  now: Date = new Date(),
) {
  const from = utcDay(now);
  let through: Date;
  if (window === 'closingSoon') {
    through = new Date(from);
    through.setUTCDate(through.getUTCDate() + 30);
  } else {
    const targetMonth = from.getUTCMonth() + 3;
    const lastDay = new Date(
      Date.UTC(from.getUTCFullYear(), targetMonth + 1, 0),
    ).getUTCDate();
    through = new Date(
      Date.UTC(
        from.getUTCFullYear(),
        targetMonth,
        Math.min(from.getUTCDate(), lastDay),
      ),
    );
  }
  return { from, through };
}
export const settingsSchema = z.object({ autoPublish: z.boolean() }).strict();
export const bulkSchema = z
  .object({ ids: z.array(idSchema).min(1).max(100) })
  .strict();
export type ScholarshipInput = z.infer<typeof scholarshipInputSchema>;
export type ScholarshipFilters = z.infer<typeof filterSchema>;
export type Scholarship = ScholarshipInput & {
  id: string;
  dedupeKey: string;
  linkVerifiedAt: string | null;
  linkCheckFailedAt?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
export type ScholarshipPage = {
  items: Scholarship[];
  total: number;
  page: number;
  limit: number;
};

export const moderationActionSchema = z.enum(['approve', 'reject']);
export const jobNameSchema = z.enum([
  'ingest',
  'deadline-alerts',
  'newsletter-dispatch',
  'verify-links',
]);

// Export the same runtime error constructor across CommonJS / ESM boundaries.
export { ZodError } from 'zod';

export const degreeOptions = [
  { value: 'BACHELOR', slug: 'bachelors', label: "Bachelor's" },
  { value: 'MASTER', slug: 'masters', label: "Master's" },
  { value: 'PHD', slug: 'phd', label: 'PhD' },
  { value: 'FELLOWSHIP', slug: 'fellowship', label: 'Fellowship' },
  { value: 'POSTDOC', slug: 'postdoctoral', label: 'Postdoctoral' },
  { value: 'INTERNSHIP', slug: 'internship', label: 'Internship' },
] as const;
export const fundingLabels = {
  FULL: 'Fully Funded',
  PARTIAL: 'Partial Funding',
  TUITION_ONLY: 'Tuition Only',
  STIPEND_ONLY: 'Stipend Only',
};
export const englishLabels = {
  REQUIRED: 'English proof required',
  WAIVED: 'English proof waived',
  ALTERNATIVE_ACCEPTED: 'Alternative proof accepted',
  NOT_SPECIFIED: 'Not specified',
};

export const scholarshipEventSchema = z
  .object({ type: z.enum(['VIEW', 'OUTBOUND_CLICK']) })
  .strict();

export function isOfficialLinkVerified(item: {
  isSample: boolean;
  linkVerifiedAt: string | null;
  linkCheckFailedAt?: string | null;
}) {
  if (item.isSample || !item.linkVerifiedAt) return false;
  const checked = Date.parse(item.linkVerifiedAt);
  return (
    Number.isFinite(checked) &&
    (!item.linkCheckFailedAt || Date.parse(item.linkCheckFailedAt) < checked)
  );
}

export { z } from 'zod';

// AI returns nullable facts; missing required publication fields must be reviewed,
// rather than filled with guesses. Editorial/system fields are server-owned.
function nullableFact<T extends z.ZodTypeAny>(
  field: T,
): z.ZodType<z.output<T> | null> {
  return (
    field instanceof z.ZodDefault ? field.removeDefault() : field
  ).nullable();
}
const factFields = scholarshipFields.omit({
  slug: true,
  status: true,
  source: true,
  sourceUrl: true,
  aiConfidence: true,
  isSample: true,
  bannerImageUrl: true,
  intakeYear: true,
  eligibilityScope: true,
}).shape;
const nullableFacts = Object.fromEntries(
  Object.entries(factFields).map(([key, field]) => [key, nullableFact(field)]),
) as {
  [K in keyof typeof factFields]: z.ZodType<z.output<
    (typeof factFields)[K]
  > | null>;
};
export const aiFactsSchema = z.object(nullableFacts).strict();
export const aiExtractionSchema = z
  .object({
    facts: aiFactsSchema,
    intakeYear: z.number().int().min(2000).max(2200).nullable(),
    confidence: z.number().min(0).max(1),
    evidence: z
      .array(
        z
          .object({
            field: z.string().max(160),
            quote: z.string().min(1).max(1000),
          })
          .strict(),
      )
      .max(100),
  })
  .strict();
export type AiExtraction = z.infer<typeof aiExtractionSchema>;
export const magicPasteSchema = z
  .object({
    url: safeUrl.optional(),
    text: z.string().trim().min(40).max(60000).optional(),
    sourceUrl: safeUrl.optional(),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (!v.url && !v.text)
      ctx.addIssue({ code: 'custom', message: 'Provide a URL or source text' });
    if (v.text && !v.sourceUrl)
      ctx.addIssue({
        code: 'custom',
        path: ['sourceUrl'],
        message: 'Source URL is required for pasted text',
      });
    if (v.url && v.text)
      ctx.addIssue({ code: 'custom', message: 'Choose URL or text, not both' });
  });
export const ingestionSourceSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    type: z.enum(['RSS', 'SCRAPER']),
    url: safeUrl,
    enabled: z.boolean().default(false),
  })
  .strict();
export type IngestionSourceInput = z.infer<typeof ingestionSourceSchema>;

type EligibilityRules = {
  eligibilityScope?: EligibilityScope;
  eligibleRegions: z.infer<typeof scholarshipFields.shape.hostRegion>[];
  eligibleCountries: string[];
  excludedCountries: string[];
  openToAfricanStudents: boolean;
};
export function inferEligibilityScope(
  v: Omit<EligibilityRules, 'eligibilityScope' | 'openToAfricanStudents'> & {
    openToAfricanStudents?: boolean;
  },
): EligibilityScope {
  if (v.eligibleRegions.includes('GLOBAL'))
    return v.excludedCountries.length ? 'UNSPECIFIED' : 'WORLDWIDE';
  if (
    v.eligibleRegions.length &&
    !v.eligibleCountries.length &&
    (!v.openToAfricanStudents || v.eligibleRegions.includes('AFRICA'))
  )
    return 'CONTINENTS';
  if (
    v.eligibleCountries.length &&
    !v.eligibleRegions.length &&
    !v.openToAfricanStudents
  )
    return 'COUNTRIES';
  return 'UNSPECIFIED';
}
export function normalizeEligibility(v: EligibilityRules) {
  const scope =
    v.eligibilityScope && v.eligibilityScope !== 'UNSPECIFIED'
      ? v.eligibilityScope
      : inferEligibilityScope(v);
  const eligibleRegions =
    scope === 'WORLDWIDE'
      ? ['GLOBAL' as const]
      : scope === 'COUNTRIES'
        ? []
        : v.eligibleRegions;
  const eligibleCountries =
    scope === 'WORLDWIDE' || scope === 'CONTINENTS' ? [] : v.eligibleCountries;
  return {
    eligibilityScope: scope,
    eligibleRegions,
    eligibleCountries,
    openToAfricanStudents:
      scope === 'WORLDWIDE' || eligibleRegions.includes('AFRICA')
        ? true
        : scope === 'UNSPECIFIED'
          ? v.openToAfricanStudents
          : eligibleCountries.some((c) => countryRegionMap.get(c) === 'AFRICA'),
  };
}
export function isWorldwide(v: {
  eligibleRegions: readonly string[];
  excludedCountries: readonly string[];
}) {
  return v.eligibleRegions.includes('GLOBAL') && !v.excludedCountries.length;
}

export const staffCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z
      .string()
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    temporaryPassword: z.string().min(12).max(256),
    role: z.literal('EDITOR').default('EDITOR'),
  })
  .strict();
export const staffStatusSchema = z
  .object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'REVOKED']) })
  .strict();
export const staffPasswordSchema = z
  .object({ temporaryPassword: z.string().min(12).max(256) })
  .strict();
export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1).max(256),
    newPassword: z.string().min(12).max(256),
  })
  .strict()
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: 'Choose a different password',
  });
export type StaffActor = {
  id: string;
  email: string;
  name: string | null;
  role: 'ADMIN' | 'EDITOR';
  status: 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  sessionVersion: number;
  mustChangePassword: boolean;
};
export type StaffScholarship = Scholarship & {
  postedById: string | null;
  postedByName: string | null;
};
export const faqInputSchema = z
  .object({
    question: z.string().trim().min(5).max(250),
    answer: z.string().trim().min(10).max(6000),
    published: z.boolean().default(false),
    position: z.number().int().min(0).max(10000).default(0),
  })
  .strict();
export const inquiryInputSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z
      .string()
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    message: z.string().trim().min(10).max(4000),
  })
  .strict();
export const inquiryStatusSchema = z.object({ resolved: z.boolean() }).strict();
export type FaqEntry = z.infer<typeof faqInputSchema> & { id: string };

// Public assistant accepts questions only; no client-supplied context, roles or URLs.
export const assistantRequestSchema = z
  .object({
    message: z.string().trim().min(1).max(800),
    previousScholarshipSlugs: z
      .array(
        z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
          .max(200),
      )
      .max(3)
      .optional(),
    previousQuestions: z
      .array(z.string().trim().min(1).max(800))
      .max(3)
      .default([]),
  })
  .strict();
export const assistantPlanSchema = z
  .object({
    intent: z.enum([
      'SEARCH',
      'COSTS',
      'VERIFICATION',
      'USAGE',
      'FAQ',
      'OTHER',
    ]),
    unhandledCriteria: z
      .array(z.string().trim().min(1).max(120))
      .max(5)
      .nullable()
      .optional(),
    selectedResult: z.number().int().min(1).max(3).nullable().optional(),
    q: z.string().trim().max(100).nullable(),
    hostCountry: isoCountry.nullable(),
    eligibleCountry: isoCountry.nullable(),
    eligibleRegion: regionSchema.nullable(),
    degreeLevel: z.enum(degreeLevels).nullable(),
    fundingType: scholarshipFields.shape.fundingType.nullable(),
    englishRequirement: z
      .enum(['REQUIRED', 'WAIVED', 'ALTERNATIVE_ACCEPTED'])
      .nullable(),
    eligibilityScope: z
      .enum(['WORLDWIDE', 'CONTINENTS', 'COUNTRIES'])
      .nullable(),
    openToAfricanStudents: z.boolean().nullable(),
    deadlineWindow: z
      .enum(['closingSoon', 'next3Months', 'rolling', 'open'])
      .nullable(),
  })
  .strict();
export type AssistantPlan = z.infer<typeof assistantPlanSchema>;
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
export const assistantResponseSchema = z
  .object({
    mode: z.enum(['AI', 'BASIC', 'GUIDE']),
    answer: z.array(z.string().max(5000)).min(1).max(8),
    sources: z
      .array(
        z
          .object({
            title: z.string().max(300),
            href: z
              .string()
              .max(1200)
              .regex(
                /^\/(?:scholarships(?:[/?][a-zA-Z0-9%?=&+._~-]*)?|faq|how-we-verify|contact|about|privacy)$/,
              ),
          })
          .strict(),
      )
      .max(5),
  })
  .strict();
export type AssistantResponse = z.infer<typeof assistantResponseSchema>;

// Explicit server CLI provisioning only; these values never participate in login.
const setupPassword = z.string().min(12).max(256);
const optionalSetup = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());
export const accountSetupSchema = z
  .object({
    ADMIN_EMAIL: z
      .string()
      .trim()
      .email()
      .transform((v) => v.toLowerCase()),
    ADMIN_PASSWORD: setupPassword,
    ADMIN_NAME: optionalSetup(z.string().trim().min(2).max(120)).default(
      'Administrator',
    ),
    DEMO_STAFF_EMAIL: optionalSetup(
      z
        .string()
        .trim()
        .email()
        .transform((v) => v.toLowerCase()),
    ),
    DEMO_STAFF_PASSWORD: optionalSetup(setupPassword),
    DEMO_STAFF_NAME: optionalSetup(z.string().trim().min(2).max(120)).default(
      'Demo Editor',
    ),
  })
  .superRefine((v, ctx) => {
    if (!!v.DEMO_STAFF_EMAIL !== !!v.DEMO_STAFF_PASSWORD)
      ctx.addIssue({
        code: 'custom',
        message: 'Provide both demo staff email and password',
        path: ['DEMO_STAFF_EMAIL'],
      });
    if (v.DEMO_STAFF_EMAIL === v.ADMIN_EMAIL)
      ctx.addIssue({
        code: 'custom',
        message: 'Use separate Admin and Editor email addresses',
        path: ['DEMO_STAFF_EMAIL'],
      });
    if (v.DEMO_STAFF_PASSWORD === v.ADMIN_PASSWORD)
      ctx.addIssue({
        code: 'custom',
        message: 'Use different Admin and Editor passwords',
        path: ['DEMO_STAFF_PASSWORD'],
      });
  });
export type AccountSetup = z.infer<typeof accountSetupSchema>;

export const aiApprovalSchema = z
  .object({
    scholarship: scholarshipInputSchema,
    reviewConfirmed: z.literal(true),
  })
  .strict();
export type AiDraftView = {
  id: string;
  sourceUrl: string;
  title: string;
  bannerImageUrl: string | null;
  confidence: number;
  missing: string[];
  draft: Partial<ScholarshipInput>;
};

export const newsletterSubscribeSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    consent: z.literal(true),
  })
  .strict();
export const newsletterTokenSchema = z
  .object({ token: z.string().regex(/^[a-f0-9]{64}$/) })
  .strict();

export const assistantReplySchema = z
  .object({
    answer: z
      .array(
        z
          .string()
          .trim()
          .min(1)
          .max(3500)
          .refine(
            (v) => !/https?:\/\/|www\./i.test(v),
            'Use source references instead of URLs',
          ),
      )
      .min(1)
      .max(6),
    sourceIds: z
      .array(z.string().regex(/^[A-Z][0-9]{1,2}$/))
      .min(1)
      .max(5),
  })
  .strict();
export type AssistantReply = z.infer<typeof assistantReplySchema>;
