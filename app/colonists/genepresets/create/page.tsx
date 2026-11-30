import { Container } from "@mantine/core";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import GenePresetEditor from "../GenePresetEditor";

export default async function CreateGenePresetPage({
    searchParams,
}: {
    searchParams: Promise<{
        colonistId?: string;
    }>;
}) {
    const params = await searchParams;

    let initialData:
        | {
            name: string;
            description: string;
            genes: {
                geneId: number;
                geneType: "ENDOGENE" | "XENOGENE";
            }[];
        }
        | undefined;

    if (params.colonistId) {
        const colonistId = Number(params.colonistId);

        if (!Number.isInteger(colonistId) || colonistId <= 0) {
            notFound();
        }

        const colonist = await prisma.colonist.findUnique({
            where: {
                id: colonistId,
            },
            select: {
                firstName: true,
                nickname: true,
                lastName: true,
                colonistGenes: {
                    select: {
                        geneId: true,
                        geneType: true,
                    },
                },
                legacy: {
                    select: {
                        id: true,
                        name: true,
                        color: true,
                    },
                },
            },
        });

        if (!colonist) {
            notFound();
        }

        const colonistName = [
            colonist.firstName,
            colonist.nickname
                ? `"${colonist.nickname}"`
                : null,
            colonist.lastName,
        ]
            .filter(Boolean)
            .join(" ");

        initialData = {
            name: colonistName,
            description: `A preset based on the genes from ${colonistName}.`,
            genes: colonist.colonistGenes,
        };
    }

    const availableGenes = await prisma.gene.findMany({
        include: {
            geneTraits: {
                include: {
                    trait: true,
                },
            },
            legacy: {
                select: {
                    id: true,
                    name: true,
                    color: true,
                },
            },
        },
        orderBy: {
            name: "asc",
        },
    });

    return (
        <Container size="lg" py="md">
            <GenePresetEditor
                mode="create"
                availableGenes={availableGenes}
                initialData={initialData}
            />
        </Container>
    );
}