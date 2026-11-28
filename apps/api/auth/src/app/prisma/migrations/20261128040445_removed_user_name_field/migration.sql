/*
  Warnings:

  - You are about to drop the column `userName` on the `Auth` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Auth_userName_key";

-- AlterTable
ALTER TABLE "Auth" DROP COLUMN "userName";
