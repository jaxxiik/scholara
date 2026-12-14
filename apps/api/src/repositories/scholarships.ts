import { Prisma, type Scholarship } from '@prisma/client';
import { buildSearchWhere, searchOrder } from './search';
import { prisma } from '../db';
import { utcDay, type ScholarshipFilters } from '@scholara/shared';
// Read actual row columns, as the discovery query does. This keeps public reads
// compatible while the additive application-details migration awaits deployment.
export type ScholarshipRow = Omit<Scholarship, 'applicationDetails'> & {
  applicationDetails?: string;
};
export function readRecord(row: ScholarshipRow): Scholarship {
  return { ...row, applicationDetails: row.applicationDetails ?? '' };
}
async function findRecord(where: Prisma.Sql) {
  const rows = await prisma.$queryRaw<ScholarshipRow[]>(
    Prisma.sql`SELECT s.* FROM "Scholarship" s WHERE ${where} LIMIT 1`,
  );
  return rows[0] ? readRecord(rows[0]) : null;
}
export const scholarshipRepository = {
  async related(
    item: Pick<Scholarship, 'id' | 'hostCountry' | 'degreeLevels' | 'isSample'>,
  ) {
    const sameDegree = item.degreeLevels.length
      ? Prisma.sql`s."degreeLevels" && ARRAY[${Prisma.join(item.degreeLevels)}]::"DegreeLevel"[]`
      : Prisma.sql`FALSE`;
    const rows = await prisma.$queryRaw<ScholarshipRow[]>(Prisma.sql`
      SELECT s.* FROM "Scholarship" s
      WHERE s."id" <> ${item.id} AND s."status" = 'PUBLISHED'
        AND s."isSample" = ${item.isSample}
        AND (s."hostCountry" = ${item.hostCountry} OR ${sameDegree})
        AND (s."isRolling" OR s."deadline" IS NULL OR s."deadline" >= ${utcDay()})
      ORDER BY s."publishedAt" DESC, s."id" ASC LIMIT 3`);
    return rows.map(readRecord);
  },
  async list(f: ScholarshipFilters, admin = false, ownerId?: string) {
    const base = buildSearchWhere(f, admin);
    const where = ownerId
      ? Prisma.sql`(${base} AND s."postedById"=${ownerId} AND s."status" IN ('DRAFT','PENDING_REVIEW'))`
      : base;
    const [items, counts] = await prisma.$transaction([
      prisma.$queryRaw<ScholarshipRow[]>(
        Prisma.sql`SELECT s.* FROM "Scholarship" s WHERE ${where} ORDER BY ${searchOrder(f)} LIMIT ${f.limit} OFFSET ${(f.page - 1) * f.limit}`,
      ),
      prisma.$queryRaw<{ total: bigint }[]>(
        Prisma.sql`SELECT count(*) AS total FROM "Scholarship" s WHERE ${where}`,
      ),
    ]);
    const total = Number(counts[0]?.total ?? 0);
    return {
      items: items.map(readRecord),
      total,
      page: f.page,
      limit: f.limit,
    };
  },
  byId: (id: string) => findRecord(Prisma.sql`s."id" = ${id}`),
  bySlug: (slug: string) => findRecord(Prisma.sql`s."slug" = ${slug}`),
  create: (data: Prisma.ScholarshipCreateInput) =>
    prisma.scholarship.create({ data }),
  update: (id: string, data: Prisma.ScholarshipUpdateInput) =>
    prisma.scholarship.update({ where: { id }, data }),
  updateOwned: (
    id: string,
    ownerId: string,
    data: Prisma.ScholarshipUpdateInput,
  ) =>
    prisma.scholarship.update({
      where: {
        id,
        postedById: ownerId,
        status: { in: ['DRAFT', 'PENDING_REVIEW'] },
      },
      data,
    }),
  verifyResult: (id: string, officialUrl: string, success: boolean) =>
    prisma.scholarship.updateMany({
      where: { id, officialUrl },
      data: success
        ? { linkVerifiedAt: new Date(), linkCheckFailedAt: null }
        : { linkCheckFailedAt: new Date() },
    }),
  remove: (id: string) => prisma.scholarship.delete({ where: { id } }),
};
