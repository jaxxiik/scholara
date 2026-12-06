CREATE TYPE "EligibilityScope" AS ENUM ('UNSPECIFIED','WORLDWIDE','CONTINENTS','COUNTRIES');
ALTER TABLE "Scholarship" ADD COLUMN "eligibilityScope" "EligibilityScope" NOT NULL DEFAULT 'UNSPECIFIED';
UPDATE "Scholarship" SET "eligibilityScope"=CASE
 WHEN 'GLOBAL'=ANY("eligibleRegions") AND cardinality("excludedCountries")=0 THEN 'WORLDWIDE'::"EligibilityScope"
 WHEN NOT ('GLOBAL'=ANY("eligibleRegions")) AND cardinality("eligibleRegions")>0 AND cardinality("eligibleCountries")=0 AND (NOT "openToAfricanStudents" OR 'AFRICA'=ANY("eligibleRegions")) THEN 'CONTINENTS'::"EligibilityScope"
 WHEN cardinality("eligibleRegions")=0 AND cardinality("eligibleCountries")>0 AND NOT "openToAfricanStudents" THEN 'COUNTRIES'::"EligibilityScope"
 ELSE 'UNSPECIFIED'::"EligibilityScope" END;
CREATE INDEX "Scholarship_eligibilityScope_idx" ON "Scholarship"("eligibilityScope");
UPDATE "Scholarship" SET "eligibleCountries"=ARRAY[]::TEXT[] WHERE "eligibilityScope"='WORLDWIDE';
ALTER TABLE "Scholarship" ADD CONSTRAINT "Scholarship_worldwide_scope_check" CHECK ("eligibilityScope" <> 'WORLDWIDE' OR ('GLOBAL'=ANY("eligibleRegions") AND cardinality("excludedCountries")=0 AND cardinality("eligibleCountries")=0));

-- Refresh only the original, clearly identified seed records. Never rename real listings.
WITH previews(slug,title,provider) AS (VALUES
('sample-university-masters-award-1','Northbridge Graduate Scholarship','Northbridge Institute'),
('sample-university-masters-award-2','Research Futures Fellowship','Alder Research Foundation'),
('sample-university-masters-award-3','Global Leaders Postgraduate Award','Meridian College'),
('sample-university-masters-award-4','Emerging Researchers Scholarship','Cedar Research Institute'),
('sample-university-masters-award-5','International Excellence Award','Westhaven University'),
('sample-university-masters-award-6','Future Scholars Research Grant','Linden Graduate School'),
('sample-university-masters-award-7','New Horizons Graduate Scholarship','Riverton Institute'),
('sample-university-masters-award-8','Sustainable Futures Award','Hawthorn College'),
('sample-university-masters-award-9','Public Leadership Scholarship','Beacon Graduate School'),
('sample-university-masters-award-10','Discovery Research Fellowship','Elmbridge Institute'))
UPDATE "Scholarship" s SET "title"=p.title,"providerName"=p.provider,"summary"='Fictional preview listing for exploring funding, eligibility and application planning. This is not an application opportunity.',"updatedAt"=CURRENT_TIMESTAMP
FROM previews p WHERE s."slug"=p.slug AND s."isSample"=true AND s."title" LIKE 'Sample University%FAKE DEMO%';
ALTER TABLE "Scholarship" ADD CONSTRAINT "Scholarship_continents_scope_check" CHECK ("eligibilityScope" <> 'CONTINENTS' OR (cardinality("eligibleRegions")>0 AND NOT ('GLOBAL'=ANY("eligibleRegions")) AND cardinality("eligibleCountries")=0));
ALTER TABLE "Scholarship" ADD CONSTRAINT "Scholarship_countries_scope_check" CHECK ("eligibilityScope" <> 'COUNTRIES' OR (cardinality("eligibleRegions")=0 AND cardinality("eligibleCountries")>0));
