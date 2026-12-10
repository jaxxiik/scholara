CREATE TABLE "AiDraft" (
 "id" TEXT NOT NULL PRIMARY KEY,
 "sourceUrl" TEXT NOT NULL,
 "extraction" JSONB NOT NULL,
 "bannerImageUrl" TEXT,
 "status" "ScholarshipStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "reviewedAt" TIMESTAMP(3)
);
CREATE UNIQUE INDEX "AiDraft_sourceUrl_key" ON "AiDraft"("sourceUrl");
CREATE INDEX "AiDraft_status_createdAt_idx" ON "AiDraft"("status","createdAt");
ALTER TABLE "AiDraft" ENABLE ROW LEVEL SECURITY;
