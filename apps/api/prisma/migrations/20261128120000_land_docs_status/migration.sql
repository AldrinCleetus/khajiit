-- CreateEnum
CREATE TYPE "LandUseType" AS ENUM ('GARDEN_DRY_LAND', 'PADDY_WETLAND', 'CONVERTED', 'COMMERCIAL', 'OTHER');

-- CreateEnum
CREATE TYPE "DeedOrigin" AS ENUM ('STANDALONE_DEED', 'PATTAYAM_GOVT_ASSIGNMENT', 'INHERITED', 'OTHER');

-- CreateEnum
CREATE TYPE "DocAvailability" AS ENUM ('YES', 'NO', 'NOT_STATED');

-- AlterTable
ALTER TABLE "PropertyMetadata" ADD COLUMN     "deedOrigin" "DeedOrigin",
ADD COLUMN     "digitalSketch" "DocAvailability" NOT NULL DEFAULT 'NOT_STATED',
ADD COLUMN     "encumbranceCertificate" "DocAvailability" NOT NULL DEFAULT 'NOT_STATED',
ADD COLUMN     "landTaxReceipt" "DocAvailability" NOT NULL DEFAULT 'NOT_STATED',
ADD COLUMN     "landUseType" "LandUseType",
ADD COLUMN     "possessionCertificate" "DocAvailability" NOT NULL DEFAULT 'NOT_STATED',
ADD COLUMN     "surveyNumber" TEXT,
ADD COLUMN     "thandaper" "DocAvailability" NOT NULL DEFAULT 'NOT_STATED',
ADD COLUMN     "titleDeed" "DocAvailability" NOT NULL DEFAULT 'NOT_STATED';
