CREATE UNIQUE INDEX "BedAllocation_bedId_active_unique"
ON "BedAllocation" ("bedId")
WHERE "status" = 'ACTIVE';

CREATE UNIQUE INDEX "BedAllocation_admissionId_active_unique"
ON "BedAllocation" ("admissionId")
WHERE "status" = 'ACTIVE';
