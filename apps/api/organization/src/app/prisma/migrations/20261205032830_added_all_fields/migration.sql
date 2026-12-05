-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "organizationName" VARCHAR(50) NOT NULL,
    "organizationEmail" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "slogan" VARCHAR(100) NOT NULL,
    "logo" TEXT NOT NULL,
    "members" TEXT[],
    "admin" TEXT NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_id_key" ON "Organization"("id");

-- CreateIndex
CREATE UNIQUE INDEX "Organization_organizationEmail_key" ON "Organization"("organizationEmail");
