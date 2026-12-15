
import { prisma } from "@/lib/prisma";
import { Stack } from "@mantine/core";
import ColonistNavigation from "../ColonistNavigation";
import ColonistHeader from "@/app/components/ColonistHeader";
import GenesCard from "./GenesCard";

export default async function ColonistGenesPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const colonistId = Number(id);

    const colonist = await prisma.colonist.findUnique({
        where: { id: colonistId },
        include: {
            legacy: true,
            genePreset: {
                select: {
                    id: true,
                    name: true,
                    version: true,
                },
            },
            colonistGenes: {
                include: {
                    gene: {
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
                    },
                },
                orderBy: {
                    gene: {
                        name: "asc",
                    },
                },
            },
        },
    });

    if (!colonist) {
        return <h1>Colonist not found</h1>;
    }

    const [availableGenes, presets, sourceColonists] = await Promise.all([
        prisma.gene.findMany({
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
            orderBy: { name: "asc" },
        }),

        prisma.genePreset.findMany({
            select: {
                id: true,
                name: true,
                description: true,
                version: true,
                genes: {
                    select: {
                        geneId: true,
                        geneType: true,
                    },
                },
            },
            orderBy: { name: "asc" },
        }),

        prisma.colonist.findMany({
            where: {
                id: { not: colonistId },
            },
            select: {
                id: true,
                firstName: true,
                nickname: true,
                lastName: true,
                imageURL: true,
                isDead: true,
                legacy: {
                    select: {
                        name: true,
                        color: true,
                    },
                },
                colonistGenes: {
                    select: {
                        geneId: true,
                        geneType: true,
                        isActive: true,
                    },
                },
            },
            orderBy: [
                { firstName: "asc" },
                { lastName: "asc" },
            ],
        }),
    ]);

    return (
        <main
            style={{
                width: "100%",
                maxWidth: 900,
                margin: "0 auto",
                padding: "2.5rem 1.5rem",
                boxSizing: "border-box",
            }}
        >
            <Stack gap="xl">
                <ColonistHeader colonist={colonist} />

                <ColonistNavigation colonistId={colonist.id} />

                <GenesCard
                    colonistId={colonist.id}
                    genes={colonist.colonistGenes}
                    availableGenes={availableGenes}
                    presets={presets}
                    sourceColonists={sourceColonists}
                    geneIdentityName={colonist.geneIdentityName}
                    genePreset={colonist.genePreset}
                    genePresetVersion={colonist.genePresetVersion}
                />
            </Stack>
        </main>
    );
}
