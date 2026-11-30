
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
        const { endogenes, xenogenes } = body;

        if (
            !Array.isArray(endogenes) ||
            !Array.isArray(xenogenes) ||
            !endogenes.every(
                (geneId: unknown) =>
                    typeof geneId === "number" &&
                    Number.isInteger(geneId) &&
                    geneId > 0
            ) ||
            !xenogenes.every(
                (geneId: unknown) =>
                    typeof geneId === "number" &&
                    Number.isInteger(geneId) &&
                    geneId > 0
            )
        ) {
            return NextResponse.json(
                { error: "Invalid gene assignments." },
                { status: 400 }
            );
        }

        const colonist = await prisma.colonist.findUnique({
            where: {
                id: colonistId,
            },
            select: {
                id: true,
            },
        });

        if (!colonist) {
            return NextResponse.json(
                { error: "Colonist not found." },
                { status: 404 }
            );
        }

        const uniqueEndogenes = [...new Set(endogenes)];
        const uniqueXenogenes = [...new Set(xenogenes)];

        const allGeneIds = [
            ...new Set([
                ...uniqueEndogenes,
                ...uniqueXenogenes,
            ]),
        ];

        const existingGenes = await prisma.gene.findMany({
            where: {
                id: {
                    in: allGeneIds,
                },
            },
            select: {
                id: true,
            },
        });

        if (existingGenes.length !== allGeneIds.length) {
            return NextResponse.json(
                { error: "One or more genes could not be found." },
                { status: 400 }
            );
        }

        await prisma.$transaction(async (tx) => {
            await tx.geneColonist.deleteMany({
                where: {
                    colonistId,
                },
            });

            const assignments = [
                ...uniqueEndogenes.map((geneId) => ({
                    colonistId,
                    geneId,
                    geneType: "ENDOGENE" as const,
                })),
                ...uniqueXenogenes.map((geneId) => ({
                    colonistId,
                    geneId,
                    geneType: "XENOGENE" as const,
                })),
            ];

            if (assignments.length > 0) {
                await tx.geneColonist.createMany({
                    data: assignments,
                });
            }
        });

        return NextResponse.json({
            success: true,
        });
    } catch (error) {
        console.error("Failed to save colonist genes:", error);

        return NextResponse.json(
            { error: "Failed to save genes." },
            { status: 500 }
        );
    }
}
