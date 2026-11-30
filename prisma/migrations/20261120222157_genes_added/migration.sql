-- CreateEnum
CREATE TYPE "GeneType" AS ENUM ('ENDOGENE', 'XENOGENE');

-- CreateEnum
CREATE TYPE "GeneTraitRelationship" AS ENUM ('FORCED', 'SUPPRESSED');

-- AlterTable
ALTER TABLE "ColonistTrait" ADD COLUMN     "geneId" INTEGER;

-- CreateTable
CREATE TABLE "Gene" (
    "id" SERIAL NOT NULL,
    "defName" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "source" TEXT NOT NULL,
    "category" TEXT,
    "iconURL" TEXT,
    "metabolism" INTEGER NOT NULL DEFAULT 0,
    "complexity" INTEGER NOT NULL DEFAULT 0,
    "architeCost" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Gene_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneTrait" (
    "id" SERIAL NOT NULL,
    "geneId" INTEGER NOT NULL,
    "traitId" INTEGER NOT NULL,
    "relationship" "GeneTraitRelationship" NOT NULL,

    CONSTRAINT "GeneTrait_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GeneColonist" (
    "id" SERIAL NOT NULL,
    "colonistId" INTEGER NOT NULL,
    "geneId" INTEGER NOT NULL,
    "geneType" "GeneType" NOT NULL,

    CONSTRAINT "GeneColonist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenePreset" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GenePreset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GenePresetEntry" (
    "id" SERIAL NOT NULL,
    "presetId" INTEGER NOT NULL,
    "geneId" INTEGER NOT NULL,
    "geneType" "GeneType" NOT NULL,

    CONSTRAINT "GenePresetEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Gene_defName_key" ON "Gene"("defName");

-- CreateIndex
CREATE INDEX "Gene_source_idx" ON "Gene"("source");

-- CreateIndex
CREATE INDEX "Gene_category_idx" ON "Gene"("category");

-- CreateIndex
CREATE UNIQUE INDEX "GeneTrait_geneId_traitId_relationship_key" ON "GeneTrait"("geneId", "traitId", "relationship");

-- CreateIndex
CREATE INDEX "GeneColonist_colonistId_idx" ON "GeneColonist"("colonistId");

-- CreateIndex
CREATE INDEX "GeneColonist_geneId_idx" ON "GeneColonist"("geneId");

-- CreateIndex
CREATE UNIQUE INDEX "GeneColonist_colonistId_geneId_geneType_key" ON "GeneColonist"("colonistId", "geneId", "geneType");

-- CreateIndex
CREATE UNIQUE INDEX "GenePresetEntry_presetId_geneId_geneType_key" ON "GenePresetEntry"("presetId", "geneId", "geneType");

-- AddForeignKey
ALTER TABLE "ColonistTrait" ADD CONSTRAINT "ColonistTrait_geneId_fkey" FOREIGN KEY ("geneId") REFERENCES "Gene"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneTrait" ADD CONSTRAINT "GeneTrait_geneId_fkey" FOREIGN KEY ("geneId") REFERENCES "Gene"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneTrait" ADD CONSTRAINT "GeneTrait_traitId_fkey" FOREIGN KEY ("traitId") REFERENCES "Trait"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneColonist" ADD CONSTRAINT "GeneColonist_colonistId_fkey" FOREIGN KEY ("colonistId") REFERENCES "Colonist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GeneColonist" ADD CONSTRAINT "GeneColonist_geneId_fkey" FOREIGN KEY ("geneId") REFERENCES "Gene"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenePresetEntry" ADD CONSTRAINT "GenePresetEntry_presetId_fkey" FOREIGN KEY ("presetId") REFERENCES "GenePreset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GenePresetEntry" ADD CONSTRAINT "GenePresetEntry_geneId_fkey" FOREIGN KEY ("geneId") REFERENCES "Gene"("id") ON DELETE CASCADE ON UPDATE CASCADE;
