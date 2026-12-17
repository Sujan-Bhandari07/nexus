/*
  Warnings:

  - You are about to drop the column `memmbers` on the `Task` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Task" DROP COLUMN "memmbers",
ADD COLUMN     "members" TEXT[];
