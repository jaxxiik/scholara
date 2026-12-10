-- AlterTable
ALTER TABLE "Scholarship" ADD COLUMN     "applicationDetails" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "confirmationHash" TEXT,
    "confirmationExpiresAt" TIMESTAMP(3),
    "lastRequestedAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'),
    "confirmedAt" TIMESTAMP(3),
    "unsubscribeToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'),

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsletterPublication" (
    "scholarshipId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'),

    CONSTRAINT "NewsletterPublication_pkey" PRIMARY KEY ("scholarshipId")
);

-- CreateTable
CREATE TABLE "NewsletterDelivery" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "subscriberId" TEXT NOT NULL,
    "scholarshipId" TEXT,
    "kind" TEXT NOT NULL,
    "token" TEXT,
    "subject" TEXT,
    "html" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'),
    "sentAt" TIMESTAMP(3),
    "completedAs" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "retryAt" TIMESTAMP(3) NOT NULL DEFAULT (CURRENT_TIMESTAMP AT TIME ZONE 'UTC'),
    "lastError" TEXT,

    CONSTRAINT "NewsletterDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_confirmationHash_key" ON "NewsletterSubscriber"("confirmationHash");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_unsubscribeToken_key" ON "NewsletterSubscriber"("unsubscribeToken");

-- CreateIndex
CREATE INDEX "NewsletterSubscriber_status_confirmedAt_idx" ON "NewsletterSubscriber"("status", "confirmedAt");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterDelivery_key_key" ON "NewsletterDelivery"("key");

-- CreateIndex
CREATE INDEX "NewsletterDelivery_sentAt_retryAt_idx" ON "NewsletterDelivery"("sentAt", "retryAt");

-- CreateIndex
CREATE INDEX "NewsletterDelivery_subscriberId_idx" ON "NewsletterDelivery"("subscriberId");

-- CreateIndex
CREATE INDEX "NewsletterDelivery_scholarshipId_idx" ON "NewsletterDelivery"("scholarshipId");

-- AddForeignKey
ALTER TABLE "NewsletterPublication" ADD CONSTRAINT "NewsletterPublication_scholarshipId_fkey" FOREIGN KEY ("scholarshipId") REFERENCES "Scholarship"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NewsletterDelivery" ADD CONSTRAINT "NewsletterDelivery_subscriberId_fkey" FOREIGN KEY ("subscriberId") REFERENCES "NewsletterSubscriber"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NewsletterDelivery" ADD CONSTRAINT "NewsletterDelivery_scholarshipId_fkey" FOREIGN KEY ("scholarshipId") REFERENCES "Scholarship"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "NewsletterSubscriber" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterPublication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterDelivery" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterSubscriber" ADD CONSTRAINT "NewsletterSubscriber_status_check" CHECK ("status" IN ('PENDING','ACTIVE','UNSUBSCRIBED'));
ALTER TABLE "NewsletterDelivery" ADD CONSTRAINT "NewsletterDelivery_kind_check" CHECK ("kind" IN ('CONFIRMATION','PUBLICATION'));

-- Atomically capture every publication path, including AI/bulk moderation. No backfill
-- of existing posts. The unique publication marker prevents repeats on later edits.
-- SECURITY INVOKER: no public/RLS bypass and no network I/O in database transactions.
CREATE FUNCTION public.scholara_queue_publication() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, public AS $$
BEGIN
  IF (TG_OP = 'INSERT' OR OLD."status" <> 'PUBLISHED')
    AND NEW."status" = 'PUBLISHED' AND NOT NEW."isSample"
    AND (NEW."isRolling" OR NEW."deadline" IS NULL OR NEW."deadline" >= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date)
  THEN
    INSERT INTO public."NewsletterPublication" ("scholarshipId") VALUES (NEW."id") ON CONFLICT DO NOTHING;
    IF FOUND THEN
      INSERT INTO public."NewsletterDelivery" ("id","key","subscriberId","scholarshipId","kind")
      SELECT md5(NEW."id" || ':' || n."id"), 'publication:' || NEW."id" || ':' || n."id", n."id", NEW."id", 'PUBLICATION'
      FROM public."NewsletterSubscriber" n WHERE n."status" = 'ACTIVE' AND n."confirmedAt" IS NOT NULL
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.scholara_queue_publication() FROM PUBLIC;
CREATE TRIGGER "scholara_newsletter_publication" AFTER INSERT OR UPDATE OF "status", "isSample" ON public."Scholarship"
FOR EACH ROW EXECUTE FUNCTION public.scholara_queue_publication();
