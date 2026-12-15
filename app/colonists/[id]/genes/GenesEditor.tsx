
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
    Title,
    Tooltip,
} from "@mantine/core";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import GeneInfoTooltip from "./GeneInfoTooltip";
import GeneIcon from "./GeneIcon";
import GeneStatistics from "./GeneStatistics";
import {
    Plus,
    Check,
    X,
    Eye,
    EyeOff,
} from "lucide-react";
import {
    exclusiveGeneCategories,
    incompatibleGeneGroups,
} from "@/app/lib/genes/geneActivityRules";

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

type GeneAssignment = {
    geneId: number;
    isActive: boolean;
};

type GeneEditorProps = {
    mode: "edit";
    colonistId: number;
    genes: {
        id: number;
        colonistId: number;
        geneId: number;
        geneType: GeneType;
        isActive: boolean;
        gene: Gene;
    }[];
    availableGenes: Gene[];
    onClose?: () => void;
};

function getGeneTileColor(gene: Gene) {
    return gene.legacy?.color ?? "#A0A0A0";
}

function getGeneTooltipColor(gene: Gene) {
    return gene.legacy?.color ?? "#A47791";
}
function getInitialAssignments(
    genes: {
        geneId: number;
        geneType: GeneType;
        isActive: boolean;
    }[],
    availableGenes: Gene[],
    type: GeneType
): GeneAssignment[] {
    const assignments = genes.map((entry) => ({
        geneId: entry.geneId,
        geneType: entry.geneType,
        isActive: entry.isActive,
    }));

    for (const category of exclusiveGeneCategories) {
        const categoryAssignments = assignments.filter((assignment) => {
            const gene = availableGenes.find(
                (entry) => entry.id === assignment.geneId
            );

            return gene?.category === category;
        });

        if (categoryAssignments.length <= 1) continue;

        const currentlyActive = categoryAssignments.filter(
            (assignment) => assignment.isActive
        );

        // Preserve the existing choice if exactly one is active.
        // Otherwise, choose the first assignment as the active one.
        const chosen =
            currentlyActive.length === 1
                ? currentlyActive[0]
                : categoryAssignments[0];

        for (const assignment of categoryAssignments) {
            assignment.isActive = assignment === chosen;
        }
    }
    // Enforce mutually incompatible gene groups.
    for (const group of incompatibleGeneGroups) {
        const groupAssignments = assignments.filter((assignment) => {
            const gene = availableGenes.find(
                (entry) => entry.id === assignment.geneId
            );

            return gene !== undefined && group.includes(gene.defName);
        });

        const assignedDefNames = [
            ...new Set(
                groupAssignments.map((assignment) => {
                    const gene = availableGenes.find(
                        (entry) => entry.id === assignment.geneId
                    );

                    return gene!.defName;
                })
            ),
        ];

        if (assignedDefNames.length <= 1) continue;

        const activeDefNames = [
            ...new Set(
                groupAssignments
                    .filter((assignment) => assignment.isActive)
                    .map((assignment) => {
                        const gene = availableGenes.find(
                            (entry) => entry.id === assignment.geneId
                        );

                        return gene!.defName;
                    })
            ),
        ];

        const chosenDefName =
            activeDefNames.length === 1
                ? activeDefNames[0]
                : activeDefNames[0] ?? assignedDefNames[0];

        for (const assignment of groupAssignments) {
            const gene = availableGenes.find(
                (entry) => entry.id === assignment.geneId
            );

            assignment.isActive =
                gene?.defName === chosenDefName;
        }
    }
    return assignments
        .filter((assignment) => assignment.geneType === type)
        .map(({ geneId, isActive }) => ({ geneId, isActive }));
}

export default function GenesEditor({
    colonistId,
    genes,
    availableGenes,
    onClose,
}: GeneEditorProps) {
    const router = useRouter();

    const [endogenes, setEndogenes] = useState<GeneAssignment[]>(
        () => getInitialAssignments(genes, availableGenes, "ENDOGENE")
    );

    const [xenogenes, setXenogenes] = useState<GeneAssignment[]>(
        () => getInitialAssignments(genes, availableGenes, "XENOGENE")
    );

    const [geneType, setGeneType] =
        useState<GeneType>("ENDOGENE");

    const [search, setSearch] = useState("");
    const [sourceFilters, setSourceFilters] = useState<string[]>([]);
    const [categoryFilters, setCategoryFilters] = useState<string[]>([]);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const selectedAssignments =
        geneType === "ENDOGENE"
            ? endogenes
            : xenogenes;

    const selectedIds = selectedAssignments.map(
        (assignment) => assignment.geneId
    );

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
                new Set(
                    availableGenes.map((gene) => gene.source)
                )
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
        .map((assignment) =>
            availableGenes.find(
                (gene) => gene.id === assignment.geneId
            )
        )
        .filter((gene): gene is Gene => Boolean(gene));

    function removeGene(geneId: number, type: GeneType) {
        if (type === "ENDOGENE") {
            setEndogenes((current) =>
                current.filter(
                    (assignment) => assignment.geneId !== geneId
                )
            );
        } else {
            setXenogenes((current) =>
                current.filter(
                    (assignment) => assignment.geneId !== geneId
                )
            );
        }
    }

    function addGene(geneId: number, type: GeneType) {
        const gene = availableGenes.find(
            (entry) => entry.id === geneId
        );

        if (!gene) return;

        const isExclusiveCategory =
            gene.category !== null &&
            exclusiveGeneCategories.includes(gene.category);

        const incompatibleGroup = incompatibleGeneGroups.find(
            (group) => group.includes(gene.defName)
        );

        const hasActiveIncompatibleGene = incompatibleGroup
            ? [...endogenes, ...xenogenes].some((assignment) => {
                if (!assignment.isActive || assignment.geneId === geneId) {
                    return false;
                }

                const assignedGene = availableGenes.find(
                    (entry) => entry.id === assignment.geneId
                );

                return (
                    assignedGene !== undefined &&
                    incompatibleGroup.includes(assignedGene.defName)
                );
            })
            : false;

        const hasExistingCategoryGene = isExclusiveCategory
            ? [...endogenes, ...xenogenes].some((assignment) => {
                if (assignment.geneId === geneId) return false;

                const assignedGene = availableGenes.find(
                    (entry) => entry.id === assignment.geneId
                );

                return assignedGene?.category === gene.category;
            })
            : false;

        const newAssignment = {
            geneId,
            isActive: !hasExistingCategoryGene && !hasActiveIncompatibleGene,
        };

        if (type === "ENDOGENE") {
            setEndogenes((current) =>
                current.some(
                    (assignment) => assignment.geneId === geneId
                )
                    ? current
                    : [...current, newAssignment]
            );
        } else {
            setXenogenes((current) =>
                current.some(
                    (assignment) => assignment.geneId === geneId
                )
                    ? current
                    : [...current, newAssignment]
            );
        }
    }
    function toggleGene(geneId: number) {
        if (selectedIds.includes(geneId)) {
            removeGene(geneId, geneType);
        } else {
            addGene(geneId, geneType);
        }
    }

    function setGeneActive(
        geneId: number,
        type: GeneType,
        isActive: boolean
    ) {
        const gene = availableGenes.find(
            (entry) => entry.id === geneId
        );

        if (!gene) return;

        const isExclusiveCategory =
            gene.category !== null &&
            exclusiveGeneCategories.includes(gene.category);

        const incompatibleGroup = incompatibleGeneGroups.find(
            (group) => group.includes(gene.defName)
        );

        if (isActive && isExclusiveCategory) {
            setEndogenes((current) =>
                current.map((assignment) => {
                    const otherGene = availableGenes.find(
                        (entry) => entry.id === assignment.geneId
                    );

                    if (
                        assignment.geneId !== geneId &&
                        otherGene?.category === gene.category
                    ) {
                        return { ...assignment, isActive: false };
                    }

                    return assignment;
                })
            );

            setXenogenes((current) =>
                current.map((assignment) => {
                    const otherGene = availableGenes.find(
                        (entry) => entry.id === assignment.geneId
                    );

                    if (
                        assignment.geneId !== geneId &&
                        otherGene?.category === gene.category
                    ) {
                        return { ...assignment, isActive: false };
                    }

                    return assignment;
                })
            );
        }

        // Suppress other genes in the same incompatible group.
        if (isActive && incompatibleGroup) {
            const suppressIncompatible = (
                current: GeneAssignment[]
            ) =>
                current.map((assignment) => {
                    const otherGene = availableGenes.find(
                        (entry) => entry.id === assignment.geneId
                    );

                    if (
                        otherGene &&
                        otherGene.defName !== gene.defName &&
                        incompatibleGroup.includes(otherGene.defName)
                    ) {
                        return { ...assignment, isActive: false };
                    }

                    return assignment;
                });

            setEndogenes(suppressIncompatible);
            setXenogenes(suppressIncompatible);
        }

        const updateAssignments = (
            current: GeneAssignment[]
        ) =>
            current.map((assignment) =>
                assignment.geneId === geneId
                    ? { ...assignment, isActive }
                    : assignment
            );

        if (type === "ENDOGENE") {
            setEndogenes(updateAssignments);
        } else {
            setXenogenes(updateAssignments);
        }
    }

    async function saveGenes() {
        setSaving(true);
        setError(null);

        try {
            const response = await fetch(
                `/api/colonists/${colonistId}/genes`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        endogenes,
                        xenogenes,
                    }),
                }
            );

            if (!response.ok) {
                const result = await response.json();
                throw new Error(
                    result.error || "Failed to save genes."
                );
            }

            router.refresh();
            onClose?.();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while saving genes."
            );
        } finally {
            setSaving(false);
        }
    }

    function SelectedGeneGrid({
        assignments,
        type,
    }: {
        assignments: GeneAssignment[];
        type: GeneType;
    }) {
        const selectedGenes = assignments
            .map((assignment) => ({
                assignment,
                gene: availableGenes.find(
                    (gene) => gene.id === assignment.geneId
                ),
            }))
            .filter(
                (
                    entry
                ): entry is {
                    assignment: GeneAssignment;
                    gene: Gene;
                } => Boolean(entry.gene)
            )
            .sort((a, b) => {
                if (a.assignment.isActive !== b.assignment.isActive) {
                    return a.assignment.isActive ? -1 : 1;
                }

                return a.gene.name.localeCompare(b.gene.name);
            });

        return (
            <Stack gap="xs">
                <Group justify="space-between">
                    <Text fw={500} size="sm">
                        {type === "ENDOGENE"
                            ? "Endogenes"
                            : "Xenogenes"}
                    </Text>

                    <Text size="xs" c="dimmed">
                        {assignments.length}
                    </Text>
                </Group>

                {selectedGenes.length === 0 ? (
                    <Text size="xs" c="dimmed">
                        No genes selected.
                    </Text>
                ) : (
                    <SimpleGrid
                        cols={{
                            base: 4,
                            xs: 5,
                            sm: 7,
                            md: 8,
                        }}
                        spacing="xs"
                    >
                        {selectedGenes.map(({ gene, assignment }) => (
                            <GeneInfoTooltip
                                key={`${type}-${gene.id}`}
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
                                        opacity: assignment.isActive ? 1 : 0.4,
                                        position: "relative",
                                        transition: "opacity 120ms ease",
                                    }}
                                    onClick={() =>
                                        removeGene(gene.id, type)
                                    }
                                >
                                    <Tooltip
                                        label={
                                            assignment.isActive
                                                ? "Suppress gene"
                                                : "Activate gene"
                                        }
                                    >
                                        <ActionIcon
                                            size="sm"
                                            variant="subtle"
                                            color="kisa"
                                            aria-label={
                                                assignment.isActive
                                                    ? "Suppress gene"
                                                    : "Activate gene"
                                            }
                                            style={{
                                                position: "absolute",
                                                top: 3,
                                                right: 3,
                                                zIndex: 2,
                                            }}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setGeneActive(
                                                    gene.id,
                                                    type,
                                                    !assignment.isActive
                                                );
                                            }}
                                        >
                                            {assignment.isActive ? (
                                                <Eye size={14} />
                                            ) : (
                                                <EyeOff size={14} />
                                            )}
                                        </ActionIcon>
                                    </Tooltip>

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

                                        {assignment.isActive ? (
                                            <Check
                                                size={12}
                                                color="#C797AF"
                                            />
                                        ) : (
                                            <Text
                                                size="10px"
                                                c="dimmed"
                                            >
                                                Suppressed
                                            </Text>
                                        )}

                                        <X
                                            size={12}
                                            color="#C797AF"
                                        />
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
                    <div>
                        <Title order={3}>
                            Edit genes
                        </Title>

                        <Text c="dimmed" size="sm" mt={2}>
                            Manage this colonist's genes.
                        </Text>
                    </div>

                    {onClose && (
                        <Tooltip label="Cancel editing">
                            <ActionIcon
                                variant="subtle"
                                color="gray"
                                size="lg"
                                onClick={onClose}
                                aria-label="Cancel editing"
                            >
                                <X size={18} />
                            </ActionIcon>
                        </Tooltip>
                    )}
                </Group>

                <Card
                    padding="md"
                    radius="md"
                    withBorder
                    bg="#1B1B1B"
                    style={{
                        borderColor: "#292929",
                    }}
                >
                    <Stack gap="sm">
                        <Group justify="space-between">
                            <Title order={4}>
                                Selected{" "}
                                {geneType === "ENDOGENE"
                                    ? "Endogenes"
                                    : "Xenogenes"}
                            </Title>

                            <Text size="xs" c="dimmed">
                                {selectedIds.length} selected
                            </Text>
                        </Group>

                        <SelectedGeneGrid
                            assignments={selectedAssignments}
                            type={geneType}
                        />
                    </Stack>
                </Card>

                <GeneStatistics
                    genes={selectedGenesForStats}
                />

                <Card
                    padding="md"
                    radius="md"
                    withBorder
                    bg="#1B1B1B"
                    style={{
                        borderColor: "#292929",
                    }}
                >
                    <Stack gap="md">
                        <Title order={4}>
                            Gene catalogue
                        </Title>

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
                            Showing {filteredGenes.length} of{" "}
                            {availableGenes.length} genes
                        </Text>

                        <ScrollArea
                            h={420}
                            offsetScrollbars
                        >
                            <SimpleGrid
                                cols={{
                                    base: 4,
                                    xs: 5,
                                    sm: 7,
                                    md: 8,
                                }}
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
                                                bg={
                                                    isSelected
                                                        ? "#382D36"
                                                        : "#242424"
                                                }
                                                style={{
                                                    borderColor: getGeneTileColor(gene),
                                                    cursor: "pointer",
                                                    transition:
                                                        "background-color 120ms ease, border-color 120ms ease",
                                                }}
                                                onClick={() =>
                                                    toggleGene(gene.id)
                                                }
                                            >
                                                <Stack
                                                    align="center"
                                                    gap={5}
                                                >
                                                    <GeneIcon
                                                        iconURL={gene.iconURL}
                                                        iconColor={gene.iconColor}
                                                        name={gene.name}
                                                        size={40}
                                                        fallbackColor={
                                                            isSelected
                                                                ? "#D6AFC3"
                                                                : "#C797AF"
                                                        }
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
                                                        <Check
                                                            size={14}
                                                            color="#D6AFC3"
                                                        />
                                                    ) : (
                                                        <Plus
                                                            size={14}
                                                            color="#909090"
                                                        />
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
                                variant={
                                    geneType === "ENDOGENE"
                                        ? "light"
                                        : "default"
                                }
                                color="kisa"
                                styles={{
                                    root: {
                                        borderColor:
                                            geneType === "ENDOGENE"
                                                ? "#C797AF"
                                                : "#383838",
                                        color:
                                            geneType === "ENDOGENE"
                                                ? "#D6AFC3"
                                                : undefined,
                                    },
                                }}
                                onClick={() =>
                                    setGeneType("ENDOGENE")
                                }
                            >
                                Endogenes ({endogenes.length})
                            </Button>

                            <Button
                                variant={
                                    geneType === "XENOGENE"
                                        ? "light"
                                        : "default"
                                }
                                color="kisa"
                                styles={{
                                    root: {
                                        borderColor:
                                            geneType === "XENOGENE"
                                                ? "#C797AF"
                                                : "#383838",
                                        color:
                                            geneType === "XENOGENE"
                                                ? "#D6AFC3"
                                                : undefined,
                                    },
                                }}
                                onClick={() =>
                                    setGeneType("XENOGENE")
                                }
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
                            onClick={saveGenes}
                            loading={saving}
                        >
                            Save genes
                        </Button>
                    </Stack>
                </Box>
            </Stack>
        </Card>
    );
}
