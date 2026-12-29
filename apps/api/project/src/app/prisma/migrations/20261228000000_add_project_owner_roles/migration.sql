ALTER TABLE "Project" ADD COLUMN "ownerId" TEXT;
ALTER TABLE "Project" ADD COLUMN "memberRoles" JSONB NOT NULL DEFAULT '{}'::jsonb;
CREATE INDEX "Project_ownerId_idx" ON "Project"("ownerId");
