
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const legacyId = Number(id);

        if (!Number.isInteger(legacyId) || legacyId <= 0) {
            return NextResponse.json(
                { error: "Invalid legacy ID." },
                { status: 400 }
            );
        }

        const body = await request.json();
        const { geneIds, reassign = false } = body;

        if (
            !Array.isArray(geneIds) ||
            !geneIds.every(
                (geneId: unknown) =>
                    Number.isInteger(geneId) &&
                    Number(geneId) > 0
            ) ||
            typeof reassign !== "boolean"
        ) {
            return NextResponse.json(
                { error: "Invalid gene selection." },
                { status: 400 }
            );
        }

        const uniqueGeneIds = [...new Set(geneIds as number[])];

        const result = await prisma.$transaction(async (tx) => {
            const legacy = await tx.legacy.findUnique({
                where: {
                    id: legacyId,
                },
                select: {
                    id: true,
                },
            });

            if (!legacy) {
                return {
                    status: 404,
                    error: "Legacy not found.",
                };
            }

            const selectedGenes = await tx.gene.findMany({
                where: {
                    id: {
                        in: uniqueGeneIds,
                    },
                },
                select: {
                    id: true,
                    name: true,
                    legacyId: true,
                    legacy: {
                        select: {
                            name: true,
                        },
                    },
                },
            });

            if (selectedGenes.length !== uniqueGeneIds.length) {
                return {
                    status: 404,
                    error: "One or more selected genes could not be found.",
                };
            }

            const conflicts = selectedGenes.filter(
                (gene) =>
                    gene.legacyId !== null &&
                    gene.legacyId !== legacyId
            );

            if (conflicts.length > 0 && !reassign) {
                return {
                    status: 409,
                    error: "Some genes are already associated with another legacy.",
                    conflicts: conflicts.map((gene) => ({
                        id: gene.id,
                        name: gene.name,
                        legacyName: gene.legacy?.name ?? "Unknown legacy",
                    })),
                };
            }

            // Remove genes that are no longer selected for this legacy.
            await tx.gene.updateMany({
                where: {
                    legacyId,
                    ...(uniqueGeneIds.length > 0
                        ? {
                            id: {
                                notIn: uniqueGeneIds,
                            },
                        }
                        : {}),
                },
                data: {
                    legacyId: null,
                },
            });

            // Associate all selected genes with this legacy.
            if (uniqueGeneIds.length > 0) {
                await tx.gene.updateMany({
                    where: {
                        id: {
                            in: uniqueGeneIds,
                        },
                    },
                    data: {
                        legacyId,
                    },
                });
            }

            return {
                status: 200,
            };
        });

        if (result.status !== 200) {
            return NextResponse.json(
                {
                    error: result.error,
                    ...("conflicts" in result
                        ? { conflicts: result.conflicts }
                        : {}),
                },
                {
                    status: result.status,
                }
            );
        }

        return NextResponse.json({
            success: true,
        });
    } catch (error) {
        console.error(
            "Failed to save legacy gene associations:",
            error
        );

        return NextResponse.json(
            {
                error: "Failed to save gene associations.",
            },
            {
                status: 500,
            }
        );
    }
}
