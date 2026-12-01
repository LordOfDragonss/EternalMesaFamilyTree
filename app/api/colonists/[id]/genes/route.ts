
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
    exclusiveGeneCategories,
    incompatibleGeneGroups,
} from "@/app/lib/genes/geneActivityRules";

type GeneAssignmentInput =
    | number
    | {
          geneId: number;
          isActive?: boolean;
      };

type GeneAssignment = {
    colonistId: number;
    geneId: number;
    geneType: "ENDOGENE" | "XENOGENE";
    isActive: boolean;
};

function isValidAssignment(
    value: unknown
): value is GeneAssignmentInput {
    if (typeof value === "number") {
        return Number.isInteger(value) && value > 0;
    }

    if (typeof value !== "object" || value === null) {
        return false;
    }

    const assignment = value as Record<string, unknown>;

    return (
        typeof assignment.geneId === "number" &&
        Number.isInteger(assignment.geneId) &&
        assignment.geneId > 0 &&
        (assignment.isActive === undefined ||
            typeof assignment.isActive === "boolean")
    );
}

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
            !endogenes.every(isValidAssignment) ||
            !xenogenes.every(isValidAssignment)
        ) {
            return NextResponse.json(
                { error: "Invalid gene assignments." },
                { status: 400 }
            );
        }

        const colonist = await prisma.colonist.findUnique({
            where: { id: colonistId },
            select: { id: true },
        });

        if (!colonist) {
            return NextResponse.json(
                { error: "Colonist not found." },
                { status: 404 }
            );
        }

        function normalizeAssignments(
            entries: GeneAssignmentInput[],
            geneType: "ENDOGENE" | "XENOGENE"
        ) {
            const uniqueEntries = new Map<number, boolean>();

            for (const entry of entries) {
                const geneId =
                    typeof entry === "number" ? entry : entry.geneId;

                const isActive =
                    typeof entry === "number"
                        ? true
                        : entry.isActive ?? true;

                uniqueEntries.set(geneId, isActive);
            }

            return Array.from(uniqueEntries.entries()).map(
                ([geneId, isActive]) => ({
                    colonistId,
                    geneId,
                    geneType,
                    isActive,
                })
            );
        }

        const assignments: GeneAssignment[] = [
            ...normalizeAssignments(endogenes, "ENDOGENE"),
            ...normalizeAssignments(xenogenes, "XENOGENE"),
        ];

        const allGeneIds = [
            ...new Set(assignments.map((entry) => entry.geneId)),
        ];

        const existingGenes = await prisma.gene.findMany({
            where: {
                id: { in: allGeneIds },
            },
            select: {
                id: true,
                category: true,
                defName: true,
            },
        });

        if (existingGenes.length !== allGeneIds.length) {
            return NextResponse.json(
                { error: "One or more genes could not be found." },
                { status: 400 }
            );
        }

        const geneCategories = new Map(
            existingGenes.map((gene) => [gene.id, gene.category])
        );

        const geneDefNames = new Map(
            existingGenes.map((gene) => [gene.id, gene.defName])
        );

        // Enforce exclusivity for designated categories.
        for (const category of exclusiveGeneCategories) {
            const categoryAssignments = assignments.filter(
                (entry) =>
                    geneCategories.get(entry.geneId) === category
            );

            const activeGeneIds = [
                ...new Set(
                    categoryAssignments
                        .filter((entry) => entry.isActive)
                        .map((entry) => entry.geneId)
                ),
            ];

            if (activeGeneIds.length > 1) {
                const activeGeneId =
                    activeGeneIds[activeGeneIds.length - 1];

                for (const entry of categoryAssignments) {
                    entry.isActive = entry.geneId === activeGeneId;
                }
            }
        }

        // Enforce incompatibility between specific gene groups.
        for (const group of incompatibleGeneGroups) {
            const groupAssignments = assignments.filter((entry) => {
                const defName = geneDefNames.get(entry.geneId);
                return defName !== undefined && group.includes(defName);
            });

            const activeDefNames = [
                ...new Set(
                    groupAssignments
                        .filter((entry) => entry.isActive)
                        .map((entry) => geneDefNames.get(entry.geneId)!)
                ),
            ];

            if (activeDefNames.length > 1) {
                // The last active gene in the submitted order takes precedence.
                const activeDefName =
                    activeDefNames[activeDefNames.length - 1];

                for (const entry of groupAssignments) {
                    entry.isActive =
                        geneDefNames.get(entry.geneId) === activeDefName;
                }
            }
        }

        await prisma.$transaction(async (tx) => {
            await tx.geneColonist.deleteMany({
                where: { colonistId },
            });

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
