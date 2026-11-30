
import {
    ActionIcon,
    Button,
    Card,
    Group,
    SimpleGrid,
    Stack,
    Text,
    Title,
    Tooltip,
} from "@mantine/core";
import { Dna, Plus, ArrowLeft, Pencil } from "lucide-react";
import GeneIcon from "../GeneIcon";

import { prisma } from "@/lib/prisma";
import GenePresetActions from "./GenePresetActions";
import CopyPresetModal from "./CopyPresetModal";

export default async function GenePresetsPage() {
    const colonists = await prisma.colonist.findMany({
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
                    id: true,
                },
            },
        },
        orderBy: {
            id: "asc",
        },
    });
    const presets = await prisma.genePreset.findMany({
        include: {
            genes: {
                select: {
                    geneType: true,
                },
            },
            _count: {
                select: {
                    colonists: true,
                },
            },
        },
        orderBy: {
            name: "asc",
        },
    });

    return (
        <main
            style={{
                padding: "2rem",
                maxWidth: 1400,
                margin: "0 auto",
            }}
        >
            <Group justify="space-between" mb="xl">
                <div>
                    <Title order={1}>Gene Preset Library</Title>
                    <Text c="dimmed" mt={4}>
                        Manage reusable genetic configurations for your colonists.
                    </Text>
                </div>

                <Group gap="xs">
                    <Tooltip label="Back to colonists">
                        <ActionIcon
                            component="a"
                            href="/colonists"
                            variant="subtle"
                            size="lg"
                            aria-label="Back to colonists"
                            color="kisa"
                        >
                            <ArrowLeft size={18} />
                        </ActionIcon>
                    </Tooltip>

                    <CopyPresetModal colonists={colonists} />

                    {presets.length > 0 && (
                        <Tooltip label="Create preset">
                            <ActionIcon
                                component="a"
                                href="/colonists/genepresets/create"
                                variant="filled"
                                color="kisa"
                                size="lg"
                                aria-label="Create preset"
                            >
                                <Plus size={20} />
                            </ActionIcon>
                        </Tooltip>
                    )}
                </Group>
            </Group>

            <Text size="sm" c="dimmed" mb="md">
                {presets.length}{" "}
                {presets.length === 1 ? "preset" : "presets"}
            </Text>

            {presets.length > 0 ? (
                <SimpleGrid
                    cols={{
                        base: 1,
                        sm: 2,
                        lg: 3,
                    }}
                    spacing="lg"
                >
                    {presets.map((preset) => {
                        const endogeneCount = preset.genes.filter(
                            (entry) => entry.geneType === "ENDOGENE"
                        ).length;

                        const xenogeneCount = preset.genes.filter(
                            (entry) => entry.geneType === "XENOGENE"
                        ).length;

                        return (
                            <Card
                                key={preset.id}
                                padding="lg"
                                radius="md"
                                withBorder
                                bg="#161616"
                                style={{
                                    borderColor: "#292929",
                                }}
                            >
                                <Stack gap="md">
                                    <Group justify="space-between" align="flex-start">
                                        <Group gap="sm" wrap="nowrap">
                                            <Dna size={26} color="#A47791" />

                                            <div>
                                                <Title order={3}>
                                                    {preset.name}
                                                </Title>

                                                <Text size="xs" c="dimmed">
                                                    Version {preset.version}
                                                </Text>
                                            </div>
                                        </Group>
                                    </Group>

                                    <Text
                                        size="sm"
                                        c={preset.description ? undefined : "dimmed"}
                                        lineClamp={3}
                                        mih={42}
                                    >
                                        {preset.description || "No description."}
                                    </Text>

                                    <Group gap="lg">
                                        <div>
                                            <Text size="xs" c="dimmed">
                                                Endogenes
                                            </Text>
                                            <Text fw={600}>
                                                {endogeneCount}
                                            </Text>
                                        </div>

                                        <div>
                                            <Text size="xs" c="dimmed">
                                                Xenogenes
                                            </Text>
                                            <Text fw={600}>
                                                {xenogeneCount}
                                            </Text>
                                        </div>

                                        <div>
                                            <Text size="xs" c="dimmed">
                                                Colonists
                                            </Text>
                                            <Text fw={600}>
                                                {preset._count.colonists}
                                            </Text>
                                        </div>
                                    </Group>

                                    <Group justify="flex-end" gap="xs">
                                        <Tooltip label="Edit preset">
                                            <ActionIcon
                                                component="a"
                                                href={`/colonists/genepresets/${preset.id}/edit`}
                                                variant="light"
                                                color="kisa"
                                                size="lg"
                                                aria-label="Edit preset"
                                            >
                                                <Pencil size={18} />
                                            </ActionIcon>
                                        </Tooltip>

                                        <GenePresetActions
                                            presetId={preset.id}
                                            presetName={preset.name}
                                        />
                                    </Group>
                                </Stack>
                            </Card>
                        );
                    })}
                </SimpleGrid>
            ) : (
                <Card
                    padding="xl"
                    radius="md"
                    withBorder
                    bg="#161616"
                    style={{
                        borderColor: "#292929",
                        textAlign: "center",
                    }}
                >
                    <Dna
                        size={36}
                        color="#A47791"
                        style={{ margin: "0 auto" }}
                    />

                    <Text fw={600} mt="md">
                        No gene presets yet
                    </Text>

                    <Text size="sm" c="dimmed" mt="xs">
                        Create a preset to save a reusable genetic configuration.
                    </Text>

                    <Button
                        component="a"
                        href="/colonists/genepresets/create"
                        color="kisa"
                        mt="lg"
                    >
                        Create your first preset
                    </Button>
                </Card>
            )}
        </main>
    );
}
