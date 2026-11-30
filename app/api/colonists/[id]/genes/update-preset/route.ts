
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
        const { mode } = body;

        if (mode !== "MERGE" && mode !== "REPLACE") {
            return NextResponse.json(
                { error: "Invalid preset update mode." },
                { status: 400 }
            );
        }

        const result = await prisma.$transaction(async (tx) => {
            const colonist = await tx.colonist.findUnique({
                where: { id: colonistId },
                select: {
                    id: true,
                    genePresetId: true,
                    genePresetVersion: true,
                },
            });

            if (!colonist) {
                throw new Error("COLONIST_NOT_FOUND");
            }

            if (!colonist.genePresetId) {
                throw new Error("NO_ASSOCIATED_PRESET");
            }

            const preset = await tx.genePreset.findUnique({
                where: { id: colonist.genePresetId },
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

            if (preset.version <= (colonist.genePresetVersion ?? 0)) {
                throw new Error("NO_UPDATE_AVAILABLE");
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

            await tx.colonist.update({
                where: { id: colonistId },
                data: {
                    genePresetVersion: preset.version,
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

            if (error.message === "NO_ASSOCIATED_PRESET") {
                return NextResponse.json(
                    { error: "This colonist has no associated gene preset." },
                    { status: 400 }
                );
            }

            if (error.message === "PRESET_NOT_FOUND") {
                return NextResponse.json(
                    { error: "The associated gene preset could not be found." },
                    { status: 404 }
                );
            }

            if (error.message === "NO_UPDATE_AVAILABLE") {
                return NextResponse.json(
                    { error: "This colonist is already using the latest preset version." },
                    { status: 409 }
                );
            }
        }

        console.error("Failed to update gene preset:", error);

        return NextResponse.json(
            { error: "Failed to update gene preset." },
            { status: 500 }
        );
    }
}
