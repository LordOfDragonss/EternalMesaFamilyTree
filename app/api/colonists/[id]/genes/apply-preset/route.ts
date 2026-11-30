
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const colonistId = Number(id);

        if (!Number.isInteger(colonistId) || colonistId <= 0) {
            return NextResponse.json(
                { error: "Invalid colonist ID." },
                { status: 400 }
            );
        }

        const body = await request.json();
        const { presetId, mode, updateIdentityName } = body;

        if (
            typeof presetId !== "number" ||
            !Number.isInteger(presetId) ||
            presetId <= 0 ||
            !["MERGE", "REPLACE"].includes(mode) ||
            typeof updateIdentityName !== "boolean"
        ) {
            return NextResponse.json(
                { error: "Invalid preset application data." },
                { status: 400 }
            );
        }

        const result = await prisma.$transaction(async (tx) => {
            const colonist = await tx.colonist.findUnique({
                where: { id: colonistId },
                select: {
                    id: true,
                    geneIdentityName: true,
                },
            });

            if (!colonist) {
                throw new Error("COLONIST_NOT_FOUND");
            }

            const preset = await tx.genePreset.findUnique({
                where: { id: presetId },
                include: {
                    genes: {
                        select: {
                            geneId: true,
                            geneType: true,
                        },
                    },
                },
            });

            if (!preset) {
                throw new Error("PRESET_NOT_FOUND");
            }

            if (mode === "REPLACE") {
                await tx.geneColonist.deleteMany({
                    where: { colonistId },
                });
            }

            if (preset.genes.length > 0) {
                await tx.geneColonist.createMany({
                    data: preset.genes.map((entry) => ({
                        colonistId,
                        geneId: entry.geneId,
                        geneType: entry.geneType,
                    })),
                    skipDuplicates: true,
                });
            }

            const shouldSetIdentity =
                !colonist.geneIdentityName || updateIdentityName;

            await tx.colonist.update({
                where: { id: colonistId },
                data: {
                    genePresetId: preset.id,
                    genePresetVersion: preset.version,
                    ...(shouldSetIdentity
                        ? { geneIdentityName: preset.name }
                        : {}),
                },
            });

            return {
                presetName: preset.name,
                version: preset.version,
                geneCount: preset.genes.length,
                mode,
            };
        });

        return NextResponse.json({
            success: true,
            ...result,
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "COLONIST_NOT_FOUND") {
                return NextResponse.json(
                    { error: "Colonist not found." },
                    { status: 404 }
                );
            }

            if (error.message === "PRESET_NOT_FOUND") {
                return NextResponse.json(
                    { error: "Gene preset not found." },
                    { status: 404 }
                );
            }
        }

        console.error("Failed to apply gene preset:", error);

        return NextResponse.json(
            { error: "Failed to apply gene preset." },
            { status: 500 }
        );
    }
}
