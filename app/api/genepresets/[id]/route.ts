
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type GeneType = "ENDOGENE" | "XENOGENE";

type GeneEntry = {
    geneId: number;
    geneType: GeneType;
};

export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const presetId = Number(id);

        if (!Number.isInteger(presetId) || presetId <= 0) {
            return NextResponse.json(
                { error: "Invalid preset ID." },
                { status: 400 }
            );
        }

        const body = await request.json();
        const { name, description, genes } = body;

        if (
            typeof name !== "string" ||
            !name.trim()
        ) {
            return NextResponse.json(
                { error: "A preset name is required." },
                { status: 400 }
            );
        }

        if (
            description !== null &&
            description !== undefined &&
            typeof description !== "string"
        ) {
            return NextResponse.json(
                { error: "Invalid preset description." },
                { status: 400 }
            );
        }

        if (!Array.isArray(genes)) {
            return NextResponse.json(
                { error: "Invalid gene assignments." },
                { status: 400 }
            );
        }

        const validGenes: GeneEntry[] = [];

        for (const entry of genes) {
            if (
                !Number.isInteger(entry.geneId) ||
                entry.geneId <= 0 ||
                !["ENDOGENE", "XENOGENE"].includes(entry.geneType)
            ) {
                return NextResponse.json(
                    { error: "Invalid gene assignment." },
                    { status: 400 }
                );
            }

            validGenes.push({
                geneId: entry.geneId,
                geneType: entry.geneType,
            });
        }

        const uniqueGeneKeys = new Set(
            validGenes.map(
                (gene) => `${gene.geneId}:${gene.geneType}`
            )
        );

        if (uniqueGeneKeys.size !== validGenes.length) {
            return NextResponse.json(
                { error: "Duplicate gene assignments are not allowed." },
                { status: 400 }
            );
        }

        const result = await prisma.$transaction(async (tx) => {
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

            const existingKeys = preset.genes
                .map(
                    (gene) =>
                        `${gene.geneId}:${gene.geneType}`
                )
                .sort();

            const updatedKeys = validGenes
                .map(
                    (gene) =>
                        `${gene.geneId}:${gene.geneType}`
                )
                .sort();

            const compositionChanged =
                existingKeys.length !== updatedKeys.length ||
                existingKeys.some(
                    (key, index) => key !== updatedKeys[index]
                );

            if (compositionChanged) {
                const geneIds = [
                    ...new Set(validGenes.map((gene) => gene.geneId)),
                ];

                const existingGenes = await tx.gene.count({
                    where: {
                        id: { in: geneIds },
                    },
                });

                if (existingGenes !== geneIds.length) {
                    throw new Error("INVALID_GENE");
                }

                await tx.genePresetEntry.deleteMany({
                    where: {
                        presetId,
                    },
                });

                if (validGenes.length > 0) {
                    await tx.genePresetEntry.createMany({
                        data: validGenes.map((gene) => ({
                            presetId,
                            geneId: gene.geneId,
                            geneType: gene.geneType,
                        })),
                    });
                }
            }

            const updatedPreset = await tx.genePreset.update({
                where: { id: presetId },
                data: {
                    name: name.trim(),
                    description: description?.trim() || null,
                    ...(compositionChanged
                        ? { version: { increment: 1 } }
                        : {}),
                },
                select: {
                    id: true,
                    name: true,
                    version: true,
                },
            });

            return updatedPreset;
        });

        return NextResponse.json({
            success: true,
            preset: result,
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === "PRESET_NOT_FOUND") {
                return NextResponse.json(
                    { error: "Gene preset not found." },
                    { status: 404 }
                );
            }

            if (error.message === "INVALID_GENE") {
                return NextResponse.json(
                    { error: "One or more selected genes do not exist." },
                    { status: 400 }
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

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const presetId = Number(id);

        if (!Number.isInteger(presetId) || presetId <= 0) {
            return NextResponse.json(
                { error: "Invalid preset ID." },
                { status: 400 }
            );
        }

        const preset = await prisma.genePreset.findUnique({
            where: {
                id: presetId,
            },
            select: {
                id: true,
            },
        });

        if (!preset) {
            return NextResponse.json(
                { error: "Gene preset not found." },
                { status: 404 }
            );
        }

        await prisma.$transaction(async (tx) => {
            await tx.colonist.updateMany({
                where: {
                    genePresetId: presetId,
                },
                data: {
                    genePresetId: null,
                    genePresetVersion: null,
                },
            });

            await tx.genePreset.delete({
                where: {
                    id: presetId,
                },
            });
        });

        return NextResponse.json({
            success: true,
        });
    } catch (error) {
        console.error("Failed to delete gene preset:", error);

        return NextResponse.json(
            { error: "Failed to delete gene preset." },
            { status: 500 }
        );
    }
}
