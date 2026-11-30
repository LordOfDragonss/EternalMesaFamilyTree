
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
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

        const original = await prisma.genePreset.findUnique({
            where: {
                id: presetId,
            },
            include: {
                genes: true,
            },
        });

        if (!original) {
            return NextResponse.json(
                { error: "Gene preset not found." },
                { status: 404 }
            );
        }

        const duplicate = await prisma.genePreset.create({
            data: {
                name: `${original.name} Copy`,
                description: original.description,
                version: 1,
                genes: {
                    create: original.genes.map((entry) => ({
                        geneId: entry.geneId,
                        geneType: entry.geneType,
                    })),
                },
            },
            include: {
                genes: true,
            },
        });

        return NextResponse.json(
            {
                success: true,
                preset: duplicate,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Failed to duplicate gene preset:", error);

        return NextResponse.json(
            { error: "Failed to duplicate gene preset." },
            { status: 500 }
        );
    }
}
