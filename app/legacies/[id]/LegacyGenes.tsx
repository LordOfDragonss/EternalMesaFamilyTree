
"use client";

import {
    Badge,
    Button,
    Card,
    Group,
    Modal,
    MultiSelect,
    ScrollArea,
    SimpleGrid,
    Stack,
    Text,
    TextInput,
} from "@mantine/core";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, X } from "lucide-react";

import GeneInfoTooltip from "@/app/colonists/[id]/genes/GeneInfoTooltip";
import GeneIcon from "@/app/colonists/[id]/genes/GeneIcon";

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

type AvailableGene = Gene & {
    legacy: {
        id: number;
        name: string;
        color: string | null;
    } | null;
};

type LegacyGenesProps = {
    legacyId: number;
    legacyColor: string;
    genes: Gene[];
    availableGenes: AvailableGene[];
};

export default function LegacyGenes({
    legacyId,
    legacyColor,
    genes,
    availableGenes,
}: LegacyGenesProps) {
    const router = useRouter();

    const [opened, setOpened] = useState(false);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [search, setSearch] = useState("");
    const [sourceFilters, setSourceFilters] = useState<string[]>([]);
    const [categoryFilters, setCategoryFilters] = useState<string[]>([]);
    const [confirmingReassignment, setConfirmingReassignment] =
        useState(false);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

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

    const selectedGenes = useMemo(
        () =>
            selectedIds
                .map((id) =>
                    availableGenes.find((gene) => gene.id === id)
                )
                .filter(
                    (gene): gene is AvailableGene => Boolean(gene)
                ),
        [availableGenes, selectedIds]
    );

    const genesToReassign = selectedGenes.filter(
        (gene) =>
            gene.legacy !== null &&
            gene.legacy.id !== legacyId
    );

    function openEditor() {
        setSelectedIds(genes.map((gene) => gene.id));
        setSearch("");
        setSourceFilters([]);
        setCategoryFilters([]);
        setConfirmingReassignment(false);
        setError(null);
        setOpened(true);
    }

    function toggleGene(geneId: number) {
        setSelectedIds((current) =>
            current.includes(geneId)
                ? current.filter((id) => id !== geneId)
                : [...current, geneId]
        );
    }

    async function saveGenes(reassign = false) {
        setSaving(true);
        setError(null);

        try {
            const response = await fetch(
                `/api/legacies/${legacyId}/genes`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        geneIds: selectedIds,
                        reassign,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Failed to save gene associations."
                );
            }

            setOpened(false);
            setConfirmingReassignment(false);
            router.refresh();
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

    function handleSave() {
        if (genesToReassign.length > 0) {
            setConfirmingReassignment(true);
            return;
        }

        void saveGenes();
    }

    return (
        <Stack gap="md" w="100%" miw={0}>
            <Text size="sm" c="dimmed">
                Genes that represent or are particularly associated with
                this legacy.
            </Text>

            {genes.length === 0 ? (
                <Text size="sm" c="dimmed">
                    No representative genes have been assigned yet.
                </Text>
            ) : (
                <SimpleGrid
                    cols={{ base: 4, xs: 5, sm: 7, md: 8 }}
                    spacing="sm"
                    w="100%"
                    miw={0}
                >
                    {genes.map((gene) => (
                        <GeneInfoTooltip
                            key={gene.id}
                            gene={gene}
                            accentColor={legacyColor}
                        >
                            <Card
                                padding="xs"
                                radius="md"
                                withBorder
                                bg="#242424"
                                style={{
                                    minHeight: 116,
                                    borderColor: `${legacyColor}99`,
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "flex-start",
                                    gap: 8,
                                    padding: "10px 6px",
                                }}
                            >
                                <GeneIcon
                                    iconURL={gene.iconURL}
                                    iconColor={gene.iconColor}
                                    name={gene.name}
                                    size={40}
                                />

                                <Text
                                    size="xs"
                                    ta="center"
                                    lineClamp={2}
                                    style={{
                                        width: "100%",
                                        overflowWrap: "anywhere",
                                        lineHeight: 1.3,
                                        color: legacyColor,
                                    }}
                                >
                                    {gene.name}
                                </Text>
                            </Card>
                        </GeneInfoTooltip>
                    ))}
                </SimpleGrid>
            )}

            <Group justify="flex-end">
                <Button
                    size="sm"
                    variant="light"
                    color="gray"
                    leftSection={
                        genes.length > 0
                            ? <Pencil size={15} />
                            : <Plus size={15} />
                    }
                    onClick={openEditor}
                >
                    {genes.length > 0 ? "Manage genes" : "Add genes"}
                </Button>
            </Group>

            <Modal
                opened={opened}
                onClose={() => {
                    if (!saving) {
                        setOpened(false);
                        setConfirmingReassignment(false);
                    }
                }}
                title={
                    confirmingReassignment
                        ? "Reassign genes?"
                        : "Manage representative genes"
                }
                size="xl"
                centered
                closeOnClickOutside={!saving}
                closeOnEscape={!saving}
            >
                {confirmingReassignment ? (
                    <Stack gap="md">
                        <Text size="sm">
                            The following genes are currently associated
                            with another legacy. Reassigning them will
                            remove them from their current legacy.
                        </Text>

                        <Stack gap="xs">
                            {genesToReassign.map((gene) => (
                                <Group key={gene.id} justify="space-between">
                                    <Text size="sm">
                                        {gene.name}
                                    </Text>

                                    <Text
                                        size="xs"
                                        fw={600}
                                        style={{
                                            color:
                                                gene.legacy?.color ??
                                                "#AAAAAA",
                                        }}
                                    >
                                        {gene.legacy?.name}
                                    </Text>
                                </Group>
                            ))}
                        </Stack>

                        {error && (
                            <Text size="sm" c="red">
                                {error}
                            </Text>
                        )}

                        <Group justify="flex-end">
                            <Button
                                variant="default"
                                onClick={() =>
                                    setConfirmingReassignment(false)
                                }
                                disabled={saving}
                            >
                                Back
                            </Button>

                            <Button
                                color="mesa"
                                onClick={() => void saveGenes(true)}
                                loading={saving}
                            >
                                Reassign and save
                            </Button>
                        </Group>
                    </Stack>
                ) : (
                    <Stack gap="md">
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
                                    <Text fw={600}>
                                        Selected genes
                                    </Text>

                                    <Badge
                                        variant="light"
                                        color="gray"
                                    >
                                        {selectedIds.length}
                                    </Badge>
                                </Group>

                                {selectedGenes.length === 0 ? (
                                    <Text size="xs" c="dimmed">
                                        No genes selected.
                                    </Text>
                                ) : (
                                    <SimpleGrid
                                        cols={{
                                            base: 3,
                                            xs: 4,
                                            sm: 6,
                                            md: 7,
                                        }}
                                        spacing="xs"
                                    >
                                        {selectedGenes.map((gene) => (
                                            <GeneInfoTooltip
                                                key={gene.id}
                                                gene={gene}
                                                accentColor={legacyColor}
                                            >
                                                <Card
                                                    padding="xs"
                                                    radius="md"
                                                    withBorder
                                                    bg="#292929"
                                                    style={{
                                                        borderColor: `${legacyColor}99`,
                                                        cursor: "pointer",
                                                    }}
                                                    onClick={() =>
                                                        toggleGene(gene.id)
                                                    }
                                                >
                                                    <Stack
                                                        align="center"
                                                        gap={4}
                                                    >
                                                        <GeneIcon
                                                            iconURL={gene.iconURL}
                                                            iconColor={gene.iconColor}
                                                            name={gene.name}
                                                            size={36}
                                                        />

                                                        <Text
                                                            size="xs"
                                                            ta="center"
                                                            lineClamp={2}
                                                        >
                                                            {gene.name}
                                                        </Text>

                                                        <X
                                                            size={12}
                                                            color={legacyColor}
                                                        />
                                                    </Stack>
                                                </Card>
                                            </GeneInfoTooltip>
                                        ))}
                                    </SimpleGrid>
                                )}
                            </Stack>
                        </Card>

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
                                <Text fw={600}>
                                    Gene catalogue
                                </Text>

                                <TextInput
                                    placeholder="Search genes..."
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(
                                            event.currentTarget.value
                                        )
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

                                <ScrollArea h={380} offsetScrollbars>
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

                                            const assignedElsewhere =
                                                gene.legacy !== null &&
                                                gene.legacy.id !== legacyId;

                                            return (
                                                <GeneInfoTooltip
                                                    key={gene.id}
                                                    gene={gene}
                                                    accentColor={
                                                        assignedElsewhere
                                                            ? gene.legacy?.color ?? undefined
                                                            : legacyColor
                                                    }
                                                >
                                                    <Card
                                                        padding="xs"
                                                        radius="md"
                                                        withBorder
                                                        bg={
                                                            isSelected
                                                                ? "#302A30"
                                                                : "#242424"
                                                        }
                                                        style={{
                                                            borderColor:
                                                                isSelected
                                                                    ? legacyColor
                                                                    : assignedElsewhere
                                                                        ? `${gene.legacy?.color ?? "#777777"}99`
                                                                        : "#383838",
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
                                                            />

                                                            <Text
                                                                size="xs"
                                                                ta="center"
                                                                lineClamp={2}
                                                            >
                                                                {gene.name}
                                                            </Text>

                                                            {assignedElsewhere && (
                                                                <Text
                                                                    size="10px"
                                                                    ta="center"
                                                                    lineClamp={1}
                                                                    style={{
                                                                        color:
                                                                            gene.legacy?.color ??
                                                                            "#AAAAAA",
                                                                        width: "100%",
                                                                    }}
                                                                >
                                                                    {gene.legacy?.name}
                                                                </Text>
                                                            )}

                                                            {isSelected ? (
                                                                <Check
                                                                    size={14}
                                                                    color={legacyColor}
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

                        {error && (
                            <Text size="sm" c="red">
                                {error}
                            </Text>
                        )}

                        <Group justify="flex-end">
                            <Button
                                variant="default"
                                onClick={() => setOpened(false)}
                                disabled={saving}
                            >
                                Cancel
                            </Button>

                            <Button
                                style={{
                                    backgroundColor: legacyColor,
                                    color: "#161616",
                                }}
                                onClick={handleSave}
                                loading={saving}
                            >
                                Save genes
                            </Button>
                        </Group>
                    </Stack>
                )}
            </Modal>
        </Stack>
    );
}
