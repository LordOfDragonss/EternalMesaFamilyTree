
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type GeneType = "ENDOGENE" | "XENOGENE";

type PresetGeneInput = {
    geneId: number;
    geneType: GeneType;
};

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const name =
            typeof body.name === "string" ? body.name.trim() : "";

        const description =
            typeof body.description === "string"
                ? body.description.trim()
                : null;

        const genes = body.genes;

        if (!name) {
            return NextResponse.json(
                { error: "Preset name is required." },
                { status: 400 }
            );
        }

        if (
            !Array.isArray(genes) ||
            !genes.every(
                (entry: unknown) =>
                    typeof entry === "object" &&
                    entry !== null &&
                    "geneId" in entry &&
                    typeof entry.geneId === "number" &&
                    Number.isInteger(entry.geneId) &&
                    entry.geneId > 0 &&
                    "geneType" in entry &&
                    (entry.geneType === "ENDOGENE" ||
                        entry.geneType === "XENOGENE")
            )
        ) {
            return NextResponse.json(
                { error: "Invalid preset gene assignments." },
                { status: 400 }
            );
        }

        const uniqueGenes = new Map<string, PresetGeneInput>();

        for (const entry of genes as PresetGeneInput[]) {
            uniqueGenes.set(`${entry.geneId}-${entry.geneType}`, entry);
        }

        const assignments = [...uniqueGenes.values()];
        const geneIds = [...new Set(assignments.map((entry) => entry.geneId))];

        const existingGenes = await prisma.gene.findMany({
            where: {
                id: {
                    in: geneIds,
                },
            },
            select: {
                id: true,
            },
        });

        if (existingGenes.length !== geneIds.length) {
            return NextResponse.json(
                { error: "One or more genes could not be found." },
                { status: 400 }
            );
        }

        const preset = await prisma.$transaction(async (tx) => {
            return tx.genePreset.create({
                data: {
                    name,
                    description: description || null,
                    genes: {
                        create: assignments.map((entry) => ({
                            geneId: entry.geneId,
                            geneType: entry.geneType,
                        })),
                    },
                },
                include: {
                    genes: true,
                },
            });
        });

        return NextResponse.json(
            {
                success: true,
                preset,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Failed to create gene preset:", error);

        return NextResponse.json(
            { error: "Failed to create gene preset." },
            { status: 500 }
        );
    }
}
