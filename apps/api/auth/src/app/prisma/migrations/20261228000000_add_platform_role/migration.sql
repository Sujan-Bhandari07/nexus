CREATE TYPE "users"."PlatformRole" AS ENUM ('USER', 'SUPER_ADMIN');
ALTER TABLE "users"."Auth"
  ADD COLUMN "platformRole" "users"."PlatformRole" NOT NULL DEFAULT 'USER';
