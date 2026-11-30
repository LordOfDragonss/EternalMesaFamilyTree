
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
    _request: Request,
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

        await prisma.colonist.update({
            where: { id: colonistId },
            data: {
                genePresetId: null,
                genePresetVersion: null,
            },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Failed to detach gene preset:", error);

        return NextResponse.json(
            { error: "Failed to detach gene preset." },
            { status: 500 }
        );
    }
}
