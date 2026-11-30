
"use client";

import {
    ActionIcon,
    Button,
    Box,
    Card,
    Group,
    MultiSelect,
    SimpleGrid,
    ScrollArea,
    Stack,
    Text,
    TextInput,
    Textarea,
    Title,
    Tooltip,
} from "@mantine/core";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import GeneInfoTooltip from "../[id]/genes/GeneInfoTooltip";
import GeneIcon from "../[id]/genes/GeneIcon";
import GeneStatistics from "../[id]/genes/GeneStatistics";

import {
    ArrowLeft,
    Plus,
    Check,
    X,
} from "lucide-react";

type GeneType = "ENDOGENE" | "XENOGENE";

type Gene = {
    id: number;
    defName: string;
    name: string;
    description: string | null;
    source: string;
    category: string | null;
    iconURL: string | null;
    iconColor: string | null;
    metabolism: number;
    complexity: number;
    architeCost: number;
    legacy: {
        id: number;
        name: string;
        color: string | null;
    } | null;
    geneTraits: {
        id: number;
        relationship: "FORCED" | "SUPPRESSED";
        trait: {
            id: number;
            name: string | null;
            defName: string;
        };
    }[];
};

type GenePreset = {
    id: number;
    name: string;
    description: string | null;
    version: number;
    genes: {
        geneId: number;
        geneType: GeneType;
    }[];
};

type InitialPresetData = {
    name: string;
    description: string;
    genes: {
        geneId: number;
        geneType: GeneType;
    }[];
};

type GenePresetEditorProps = {
    mode: "create" | "edit";
    availableGenes: Gene[];
    preset?: GenePreset;
    initialData?: InitialPresetData;
};

function getGeneTileColor(gene: Gene) {
    return gene.legacy?.color ?? "#A0A0A0";
}

function getGeneTooltipColor(gene: Gene) {
    return gene.legacy?.color ?? "#A47791";
}

export default function GenePresetEditor({
    mode,
    availableGenes,
    preset,
    initialData,
}: GenePresetEditorProps) {
    const router = useRouter();

    const [name, setName] = useState(
        preset?.name ?? initialData?.name ?? ""
    );

    const [description, setDescription] = useState(
        preset?.description ?? initialData?.description ?? ""
    );

    const [endogenes, setEndogenes] = useState<number[]>(
        preset?.genes
            .filter((entry) => entry.geneType === "ENDOGENE")
            .map((entry) => entry.geneId) ??
        initialData?.genes
            .filter((entry) => entry.geneType === "ENDOGENE")
            .map((entry) => entry.geneId) ??
        []
    );

    const [xenogenes, setXenogenes] = useState<number[]>(
        preset?.genes
            .filter((entry) => entry.geneType === "XENOGENE")
            .map((entry) => entry.geneId) ??
        initialData?.genes
            .filter((entry) => entry.geneType === "XENOGENE")
            .map((entry) => entry.geneId) ??
        []
    );

    const [geneType, setGeneType] =
        useState<GeneType>("ENDOGENE");

    const [search, setSearch] = useState("");
    const [sourceFilters, setSourceFilters] = useState<string[]>([]);
    const [categoryFilters, setCategoryFilters] = useState<string[]>([]);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const selectedIds =
        geneType === "ENDOGENE" ? endogenes : xenogenes;

    const categories = useMemo(
        () =>
            Array.from(
                new Set(
                    availableGenes
                        .map((gene) => gene.category)
                        .filter(
                            (category): category is string =>
                                Boolean(category)
                        )
                )
            ).sort(),
        [availableGenes]
    );

    const sources = useMemo(
        () =>
            Array.from(
                new Set(availableGenes.map((gene) => gene.source))
            ).sort(),
        [availableGenes]
    );

    const filteredGenes = useMemo(() => {
        const query = search.trim().toLowerCase();

        return availableGenes.filter((gene) => {
            const matchesSearch =
                !query ||
                gene.name.toLowerCase().includes(query) ||
                gene.defName.toLowerCase().includes(query);

            const matchesSource =
                sourceFilters.length === 0 ||
                sourceFilters.includes(gene.source);

            const matchesCategory =
                categoryFilters.length === 0 ||
                (gene.category !== null &&
                    categoryFilters.includes(gene.category));

            return (
                matchesSearch &&
                matchesSource &&
                matchesCategory
            );
        });
    }, [
        availableGenes,
        search,
        sourceFilters,
        categoryFilters,
    ]);
    const selectedGenesForStats = [
        ...endogenes,
        ...xenogenes,
    ]
        .map((geneId) =>
            availableGenes.find((gene) => gene.id === geneId)
        )
        .filter((gene): gene is Gene => Boolean(gene));

    function removeGene(geneId: number, type: GeneType) {
        if (type === "ENDOGENE") {
            setEndogenes((current) =>
                current.filter((id) => id !== geneId)
            );
        } else {
            setXenogenes((current) =>
                current.filter((id) => id !== geneId)
            );
        }
    }

    function toggleGene(geneId: number) {
        if (geneType === "ENDOGENE") {
            setEndogenes((current) =>
                current.includes(geneId)
                    ? current.filter((id) => id !== geneId)
                    : [...current, geneId]
            );
        } else {
            setXenogenes((current) =>
                current.includes(geneId)
                    ? current.filter((id) => id !== geneId)
                    : [...current, geneId]
            );
        }
    }

    async function savePreset() {
        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Please enter a preset name.");
            return;
        }

        if (mode === "edit" && !preset) {
            setError("The preset could not be loaded.");
            return;
        }

        setSaving(true);
        setError(null);

        try {
            const genes = [
                ...endogenes.map((geneId) => ({
                    geneId,
                    geneType: "ENDOGENE",
                })),
                ...xenogenes.map((geneId) => ({
                    geneId,
                    geneType: "XENOGENE",
                })),
            ];

            const response = await fetch(
                mode === "edit"
                    ? `/api/genepresets/${preset!.id}`
                    : "/api/genepresets",
                {
                    method: mode === "edit" ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: trimmedName,
                        description: description.trim() || null,
                        genes,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error ||
                    `Failed to ${mode === "edit" ? "update" : "create"} preset.`
                );
            }

            router.push("/colonists/genepresets");
            router.refresh();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while saving the preset."
            );
        } finally {
            setSaving(false);
        }
    }

    function SelectedGeneGrid({
        geneIds,
        type,
    }: {
        geneIds: number[];
        type: GeneType;
    }) {
        const selectedGenes = geneIds
            .map((geneId) =>
                availableGenes.find((gene) => gene.id === geneId)
            )
            .filter((gene): gene is Gene => Boolean(gene));

        return (
            <Stack gap="xs">
                <Group justify="space-between">
                    <Text fw={500} size="sm">
                        {type === "ENDOGENE" ? "Endogenes" : "Xenogenes"}
                    </Text>

                    <Text size="xs" c="dimmed">
                        {geneIds.length}
                    </Text>
                </Group>

                {selectedGenes.length === 0 ? (
                    <Text size="xs" c="dimmed">
                        No genes selected.
                    </Text>
                ) : (
                    <SimpleGrid
                        cols={{ base: 4, xs: 5, sm: 7, md: 8 }}
                        spacing="xs"
                    >
                        {selectedGenes.map((gene) => (
                            <GeneInfoTooltip
                                key={gene.id}
                                gene={gene}
                                accentColor={getGeneTooltipColor(gene)}
                            >
                                <Card
                                    padding="xs"
                                    radius="md"
                                    withBorder
                                    bg="#29232A"
                                    style={{
                                        borderColor: getGeneTileColor(gene),
                                        cursor: "pointer",
                                    }}
                                    onClick={() => removeGene(gene.id, type)}
                                >
                                    <Stack align="center" gap={4}>
                                        <GeneIcon
                                            iconURL={gene.iconURL}
                                            iconColor={gene.iconColor}
                                            name={gene.name}
                                            size={40}
                                            fallbackColor="#D6AFC3"
                                        />

                                        <Text
                                            size="xs"
                                            ta="center"
                                            lineClamp={2}
                                            style={{
                                                color: getGeneTileColor(gene),
                                            }}
                                        >
                                            {gene.name}
                                        </Text>

                                        <X size={12} color="#C797AF" />
                                    </Stack>
                                </Card>
                            </GeneInfoTooltip>
                        ))}
                    </SimpleGrid>
                )}
            </Stack>
        );
    }

    return (
        <Card
            shadow="sm"
            padding="xl"
            radius="md"
            withBorder
            bg="#161616"
            style={{
                borderColor: "#292929",
                overflow: "visible",
            }}
        >
            <Stack gap="lg">
                <Group justify="space-between">
                    <Group gap="xs">
                        <Tooltip label="Back to Gene Preset Library">
                            <ActionIcon
                                component="a"
                                href="/colonists/genepresets"
                                variant="subtle"
                                size="lg"
                                color="kisa"
                                aria-label="Back to Gene Preset Library"
                            >
                                <ArrowLeft size={18} />
                            </ActionIcon>
                        </Tooltip>

                        <div>
                            <Title order={3}>
                                {mode === "edit"
                                    ? "Edit gene preset"
                                    : "Create gene preset"}
                            </Title>
                            <Text c="dimmed" size="sm" mt={2}>
                                {mode === "edit"
                                    ? "Modify this genetic configuration."
                                    : "Define a reusable genetic configuration."}
                            </Text>
                        </div>
                    </Group>

                    {mode === "edit" && preset && (
                        <Text size="xs" c="dimmed">
                            Version {preset.version}
                        </Text>
                    )}
                </Group>

                <Card
                    padding="md"
                    radius="md"
                    withBorder
                    bg="#1B1B1B"
                    style={{ borderColor: "#292929" }}
                >
                    <Stack gap="md">
                        <Title order={4}>Preset details</Title>

                        <TextInput
                            label="Name"
                            placeholder="e.g. Eternal, Maia, Mesa Hybrid"
                            value={name}
                            onChange={(event) =>
                                setName(event.currentTarget.value)
                            }
                            required
                            maxLength={100}
                        />

                        <Textarea
                            label="Description"
                            placeholder="Describe this genetic configuration..."
                            value={description}
                            onChange={(event) =>
                                setDescription(event.currentTarget.value)
                            }
                            autosize
                            minRows={2}
                            maxRows={5}
                        />
                    </Stack>
                </Card>

                <Card
                    padding="md"
                    radius="md"
                    withBorder
                    bg="#1B1B1B"
                    style={{ borderColor: "#292929" }}
                >
                    <Stack gap="sm">
                        <Group justify="space-between">
                            <Title order={4}>
                                Selected {geneType === "ENDOGENE" ? "Endogenes" : "Xenogenes"}
                            </Title>
                            <Text size="xs" c="dimmed">
                                {selectedIds.length} selected
                            </Text>
                        </Group>

                        <SelectedGeneGrid
                            geneIds={selectedIds}
                            type={geneType}
                        />
                    </Stack>
                </Card>
                {/* Combined gene statistics */}
                <GeneStatistics
                    genes={selectedGenesForStats}
                />
                <Card
                    padding="md"
                    radius="md"
                    withBorder
                    bg="#1B1B1B"
                    style={{ borderColor: "#292929" }}
                >
                    <Stack gap="md">
                        <Title order={4}>Gene catalogue</Title>

                        <TextInput
                            placeholder="Search genes..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.currentTarget.value)
                            }
                        />

                        <Group grow>
                            <MultiSelect
                                label="Source"
                                placeholder="All sources"
                                data={sources}
                                value={sourceFilters}
                                onChange={setSourceFilters}
                                clearable
                                searchable
                            />

                            <MultiSelect
                                label="Category"
                                placeholder="All categories"
                                data={categories}
                                value={categoryFilters}
                                onChange={setCategoryFilters}
                                clearable
                                searchable
                            />
                        </Group>

                        <Text size="xs" c="dimmed">
                            Showing {filteredGenes.length} of {availableGenes.length} genes
                        </Text>

                        <ScrollArea h={420} offsetScrollbars>
                            <SimpleGrid
                                cols={{ base: 4, xs: 5, sm: 7, md: 8 }}
                                spacing="sm"
                            >
                                {filteredGenes.map((gene) => {
                                    const isSelected =
                                        selectedIds.includes(gene.id);

                                    return (
                                        <GeneInfoTooltip
                                            key={gene.id}
                                            gene={gene}
                                            accentColor={getGeneTooltipColor(gene)}
                                        >
                                            <Card
                                                padding="xs"
                                                radius="md"
                                                withBorder
                                                bg={isSelected ? "#382D36" : "#242424"}
                                                style={{
                                                    borderColor: getGeneTileColor(gene),
                                                    cursor: "pointer",
                                                    transition:
                                                        "background-color 120ms ease, border-color 120ms ease",
                                                }}
                                                onClick={() => toggleGene(gene.id)}
                                            >
                                                <Stack align="center" gap={5}>
                                                    <GeneIcon
                                                        iconURL={gene.iconURL}
                                                        iconColor={gene.iconColor}
                                                        name={gene.name}
                                                        size={40}
                                                        fallbackColor={isSelected ? "#D6AFC3" : "#C797AF"}
                                                    />

                                                    <Text
                                                        size="xs"
                                                        ta="center"
                                                        lineClamp={2}
                                                        style={{
                                                            color: getGeneTileColor(gene),
                                                        }}
                                                    >
                                                        {gene.name}
                                                    </Text>

                                                    {isSelected ? (
                                                        <Check size={14} color="#D6AFC3" />
                                                    ) : (
                                                        <Plus size={14} color="#909090" />
                                                    )}
                                                </Stack>
                                            </Card>
                                        </GeneInfoTooltip>
                                    );
                                })}
                            </SimpleGrid>
                        </ScrollArea>
                    </Stack>
                </Card>

                <Box
                    style={{
                        position: "sticky",
                        bottom: 0,
                        zIndex: 10,
                        backgroundColor: "#161616",
                        borderTop: "1px solid #292929",
                        paddingTop: 16,
                        paddingBottom: 4,
                        marginTop: 8,
                    }}
                >
                    <Stack gap="sm">
                        <Group grow>
                            <Button
                                variant={geneType === "ENDOGENE" ? "light" : "default"}
                                color="kisa"
                                styles={{
                                    root: {
                                        borderColor: geneType === "ENDOGENE" ? "#C797AF" : "#383838",
                                        color: geneType === "ENDOGENE" ? "#D6AFC3" : undefined,
                                    },
                                }}
                                onClick={() => setGeneType("ENDOGENE")}
                            >
                                Endogenes ({endogenes.length})
                            </Button>

                            <Button
                                variant={geneType === "XENOGENE" ? "light" : "default"}
                                color="kisa"
                                styles={{
                                    root: {
                                        borderColor: geneType === "XENOGENE" ? "#C797AF" : "#383838",
                                        color: geneType === "XENOGENE" ? "#D6AFC3" : undefined,
                                    },
                                }}
                                onClick={() => setGeneType("XENOGENE")}
                            >
                                Xenogenes ({xenogenes.length})
                            </Button>
                        </Group>

                        {error && (
                            <Text c="red" size="sm">
                                {error}
                            </Text>
                        )}

                        <Button
                            color="kisa"
                            styles={{
                                root: {
                                    backgroundColor: "#B7869F",
                                    color: "#1A1418",
                                },
                            }}
                            onClick={savePreset}
                            loading={saving}
                            disabled={!name.trim()}
                        >
                            {mode === "edit" ? "Save changes" : "Create preset"}
                        </Button>
                    </Stack>
                </Box>
            </Stack>
        </Card>
    );
}
