
import { Container } from "@mantine/core";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import GenePresetEditor from "../../GenePresetEditor";

export default async function EditGenePresetPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const presetId = Number(id);

    if (!Number.isInteger(presetId) || presetId <= 0) {
        notFound();
    }

    const preset = await prisma.genePreset.findUnique({
        where: {
            id: presetId,
        },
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
    });

    if (!preset) {
        notFound();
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
                mode="edit"
                preset={preset}
                availableGenes={availableGenes}
            />
        </Container>
    );
}
