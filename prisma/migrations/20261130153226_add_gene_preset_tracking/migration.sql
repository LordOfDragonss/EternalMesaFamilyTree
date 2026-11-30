-- AlterTable
ALTER TABLE "Colonist" ADD COLUMN     "geneIdentityName" TEXT,
ADD COLUMN     "genePresetId" INTEGER,
ADD COLUMN     "genePresetVersion" INTEGER;

-- AlterTable
ALTER TABLE "GenePreset" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateIndex
CREATE INDEX "Colonist_genePresetId_idx" ON "Colonist"("genePresetId");

-- AddForeignKey
ALTER TABLE "Colonist" ADD CONSTRAINT "Colonist_genePresetId_fkey" FOREIGN KEY ("genePresetId") REFERENCES "GenePreset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
