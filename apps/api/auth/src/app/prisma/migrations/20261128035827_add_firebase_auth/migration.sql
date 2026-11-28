/*
  Warnings:

  - You are about to drop the column `name` on the `Auth` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userName]` on the table `Auth` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[firebaseId]` on the table `Auth` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `fullName` to the `Auth` table without a default value. This is not possible if the table is not empty.
  - Added the required column `profilePic` to the `Auth` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Auth` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userName` to the `Auth` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Auth" DROP COLUMN "name",
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "firebaseId" TEXT,
ADD COLUMN     "fullName" TEXT NOT NULL,
ADD COLUMN     "profilePic" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "userName" TEXT NOT NULL,
ALTER COLUMN "password" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Auth_userName_key" ON "Auth"("userName");

-- CreateIndex
CREATE UNIQUE INDEX "Auth_firebaseId_key" ON "Auth"("firebaseId");
