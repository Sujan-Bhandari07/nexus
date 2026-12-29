CREATE TABLE "OrganizationSubscriptionPayment" (
  "id" TEXT NOT NULL,
  "transactionUUID" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "planId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrganizationSubscriptionPayment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OrganizationSubscriptionPayment_transactionUUID_key"
  ON "OrganizationSubscriptionPayment"("transactionUUID");
CREATE INDEX "OrganizationSubscriptionPayment_organizationId_createdAt_idx"
  ON "OrganizationSubscriptionPayment"("organizationId", "createdAt");

ALTER TABLE "OrganizationSubscriptionPayment"
  ADD CONSTRAINT "OrganizationSubscriptionPayment_organizationId_fkey"
  FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrganizationSubscriptionPayment"
  ADD CONSTRAINT "OrganizationSubscriptionPayment_planId_fkey"
  FOREIGN KEY ("planId") REFERENCES "SubscriptionPlan"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
