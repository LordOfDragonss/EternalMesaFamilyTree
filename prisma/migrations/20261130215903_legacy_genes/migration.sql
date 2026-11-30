-- AlterTable
ALTER TABLE "Gene" ADD COLUMN     "legacyId" INTEGER;

-- AddForeignKey
ALTER TABLE "Gene" ADD CONSTRAINT "Gene_legacyId_fkey" FOREIGN KEY ("legacyId") REFERENCES "Legacy"("id") ON DELETE SET NULL ON UPDATE CASCADE;
