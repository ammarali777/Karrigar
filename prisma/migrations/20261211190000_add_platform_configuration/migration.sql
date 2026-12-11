CREATE TABLE "PlatformConfiguration" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PlatformConfiguration_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "PlatformConfiguration_updatedById_updatedAt_idx"
ON "PlatformConfiguration"("updatedById", "updatedAt");

ALTER TABLE "PlatformConfiguration"
ADD CONSTRAINT "PlatformConfiguration_updatedById_fkey"
FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
