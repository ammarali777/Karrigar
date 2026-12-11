ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'SUPER_ADMIN';

CREATE TABLE "UserRoleAssignment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "assignedById" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserRoleAssignment_pkey" PRIMARY KEY ("id")
);

INSERT INTO "UserRoleAssignment" ("id", "userId", "role", "assignedAt")
SELECT 'c' || md5("User"."id" || ':' || "User"."role"::TEXT), "User"."id", "User"."role", "User"."createdAt"
FROM "User"
;

ALTER TABLE "ProviderProfile"
ADD COLUMN "verificationReason" VARCHAR(1000);

CREATE UNIQUE INDEX "UserRoleAssignment_userId_role_key"
ON "UserRoleAssignment"("userId", "role");

CREATE INDEX "UserRoleAssignment_role_assignedAt_idx"
ON "UserRoleAssignment"("role", "assignedAt");

ALTER TABLE "UserRoleAssignment"
ADD CONSTRAINT "UserRoleAssignment_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserRoleAssignment"
ADD CONSTRAINT "UserRoleAssignment_assignedById_fkey"
FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
