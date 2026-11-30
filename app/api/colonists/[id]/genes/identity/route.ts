
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
    request: NextRequest,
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
        const { geneIdentityName } = body;

        if (
            geneIdentityName !== null &&
            typeof geneIdentityName !== "string"
        ) {
            return NextResponse.json(
                { error: "Invalid genetic identity name." },
                { status: 400 }
            );
        }

        const identityName =
            typeof geneIdentityName === "string"
                ? geneIdentityName.trim() || null
                : null;

        const colonist = await prisma.colonist.update({
            where: { id: colonistId },
            data: {
                geneIdentityName: identityName,
            },
            select: {
                id: true,
                geneIdentityName: true,
            },
        });

        return NextResponse.json({
            success: true,
            geneIdentityName: colonist.geneIdentityName,
        });
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "P2025"
        ) {
            return NextResponse.json(
                { error: "Colonist not found." },
                { status: 404 }
            );
        }

        console.error("Failed to update genetic identity:", error);

        return NextResponse.json(
            { error: "Failed to update genetic identity." },
            { status: 500 }
        );
    }
}
