-- DropForeignKey
ALTER TABLE "ResidentProfile" DROP CONSTRAINT "ResidentProfile_houseId_fkey";

-- AlterTable
ALTER TABLE "ResidentProfile" ALTER COLUMN "houseId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "ResidentProfile" ADD CONSTRAINT "ResidentProfile_houseId_fkey" FOREIGN KEY ("houseId") REFERENCES "House"("id") ON DELETE SET NULL ON UPDATE CASCADE;
