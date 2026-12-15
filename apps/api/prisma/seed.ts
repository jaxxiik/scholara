import 'dotenv/config';
import { prisma } from '../src/db';
import { scholarshipInputSchema, previewAwards } from '@scholara/shared';
import { dedupeKey } from '../src/utils/dedupe';
async function main() {
  if (process.env.NODE_ENV === 'production')
    throw new Error(
      'Demo scholarship seeding is disabled in production. Use an isolated development database.',
    );
  await prisma.siteSetting.upsert({
    where: { key: 'autoPublish' },
    create: { key: 'autoPublish', value: false },
    update: {},
  });
  for (let i = 1; i <= 10; i++) {
    const data = scholarshipInputSchema.parse({
      title: previewAwards[i - 1][0],
      slug: `sample-university-masters-award-${i}`,
      providerName: previewAwards[i - 1][1],
      providerType: 'UNIVERSITY',
      hostCountry: ['DE', 'GB', 'FR', 'ZA', 'CA'][i % 5],
      hostRegion:
        i % 5 === 3 ? 'AFRICA' : i % 5 === 4 ? 'NORTH_AMERICA' : 'EUROPE',
      degreeLevels: [i % 2 ? 'MASTER' : 'PHD'],
      fieldsOfStudy: ['All fields'],
      fundingType: i % 2 ? 'FULL' : 'PARTIAL',
      summary:
        'Fictional preview listing for exploring funding, eligibility and application planning. This is not an application opportunity.',
      description:
        '# Preview scholarship\n\nThis fictional award exists only to demonstrate the Scholara editor. Do not apply or make payments. All details are placeholders.',
      coveredItems: [
        {
          category: 'TUITION',
          label: 'Tuition support',
        },
      ],
      outOfPocketItems: [{ category: 'VISA', label: 'Visa costs' }],
      englishRequirement: i % 2 ? 'WAIVED' : 'ALTERNATIVE_ACCEPTED',
      englishNotes: 'Fictional requirement for demonstration only',
      openToAfricanStudents: true,
      eligibleRegions: ['GLOBAL'],
      isRolling: true,
      officialUrl: 'https://example.com/not-a-real-scholarship',
      requiredDocuments: [
        { key: 'transcript', label: 'Sample transcript', required: true },
        {
          key: 'statement',
          label: 'Sample personal statement',
          required: true,
        },
      ],
      tags: ['preview'],
      status: i <= 7 ? 'PUBLISHED' : 'DRAFT',
      isSample: true,
    });
    await prisma.scholarship.upsert({
      where: { slug: data.slug },
      update: {},
      create: {
        ...data,
        deadline: null,
        dedupeKey: dedupeKey(data),
        publishedAt: i <= 7 ? new Date() : null,
      },
    });
  }
}
main().finally(() => prisma.$disconnect());
