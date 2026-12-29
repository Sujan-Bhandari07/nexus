ALTER TABLE "Payment"
  ADD COLUMN "organizationId" TEXT,
  ADD COLUMN "planId" TEXT;

CREATE INDEX "Payment_organizationId_createdAt_idx"
  ON "Payment"("organizationId", "createdAt");
