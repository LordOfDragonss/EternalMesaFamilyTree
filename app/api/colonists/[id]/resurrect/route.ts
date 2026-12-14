
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
    request: Request,
    {
        params,
    }: {
        params: Promise<{ id: string }>;
    }
) {
    try {
        const { id } = await params;
        const colonistId = Number(id);

        if (
            !Number.isInteger(colonistId) ||
            colonistId <= 0
        ) {
            return NextResponse.json(
                { error: "Invalid colonist ID" },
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
                { error: "Colonist not found" },
                { status: 404 }
            );
        }

        await prisma.colonist.update({
            where: {
                id: colonistId,
            },
            data: {
                isDead: false,
                deathYear: null,
                deathMonth: null,
                deathDay: null,
            },
        });

        const forwardedHost =
            request.headers.get("x-forwarded-host");

        const forwardedProto =
            request.headers.get("x-forwarded-proto");

        const host =
            forwardedHost ??
            request.headers.get("host");

        const protocol =
            forwardedProto ?? "http";

        return NextResponse.redirect(
            new URL(
                `/colonists/${colonistId}/edit`,
                `${protocol}://${host}`
            ),
            303
        );
    } catch (error) {
        console.error(
            "Failed to resurrect colonist:",
            error
        );

        return NextResponse.json(
            {
                error: "Failed to resurrect colonist",
            },
            { status: 500 }
        );
    }
}
