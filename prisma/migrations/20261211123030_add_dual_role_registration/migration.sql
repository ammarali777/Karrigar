-- CreateEnum
CREATE TYPE "ProviderAccountType" AS ENUM ('INDIVIDUAL', 'CONTRACTOR', 'BUSINESS');

-- CreateEnum
CREATE TYPE "ProviderWorkSchedule" AS ENUM ('FULL_TIME', 'PART_TIME');

-- CreateEnum
CREATE TYPE "ProviderPricingModel" AS ENUM ('FIXED', 'HOURLY', 'PER_PROJECT', 'NEGOTIABLE');

-- CreateEnum
CREATE TYPE "PrivateAssetPurpose" AS ENUM ('PROFILE_PICTURE', 'PORTFOLIO_IMAGE', 'QUALIFICATION_DOCUMENT');

-- AlterTable
ALTER TABLE "ProviderProfile" ADD COLUMN     "accountType" "ProviderAccountType",
ADD COLUMN     "area" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "emergencyAvailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "fixedPricePaisa" INTEGER,
ADD COLUMN     "hourlyRatePaisa" INTEGER,
ADD COLUMN     "maxTravelDistanceKm" INTEGER,
ADD COLUMN     "portfolioDescription" VARCHAR(4000),
ADD COLUMN     "pricingModel" "ProviderPricingModel",
ADD COLUMN     "projectRatePaisa" INTEGER,
ADD COLUMN     "professionalTitle" TEXT,
ADD COLUMN     "profileCompletion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "province" TEXT,
ADD COLUMN     "remoteServiceAvailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "workSchedule" "ProviderWorkSchedule",
ADD COLUMN     "workingDays" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "workingHours" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "lastName" TEXT;

-- CreateTable
CREATE TABLE "CustomerProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "completeAddress" TEXT,
    "preferredLanguage" TEXT NOT NULL DEFAULT 'en',
    "notificationPreferences" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivateAsset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" "PrivateAssetPurpose" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrivateAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CustomerProfile_userId_key" ON "CustomerProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_lower_key" ON "User"(LOWER("email"));

-- CreateIndex
CREATE UNIQUE INDEX "PrivateAsset_storageKey_key" ON "PrivateAsset"("storageKey");

-- CreateIndex
CREATE INDEX "PrivateAsset_userId_purpose_createdAt_idx" ON "PrivateAsset"("userId", "purpose", "createdAt");

-- AddForeignKey
ALTER TABLE "CustomerProfile" ADD CONSTRAINT "CustomerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateAsset" ADD CONSTRAINT "PrivateAsset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
