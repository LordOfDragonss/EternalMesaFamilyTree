
"use client";

import {
    ActionIcon,
    Badge,
    Button,
    Card,
    Divider,
    Group,
    Modal,
    SimpleGrid,
    Stack,
    Text,
    TextInput,
    Title,
    Tooltip,
    UnstyledButton,
    Box,
} from "@mantine/core";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
    Pencil,
    BookMarked,
    Dna,
    Copy,
    CopyPlus,
    Search,
    ArrowLeft,
    Plus,
    Minus,
    RefreshCw,
    X,
    Unlink,
    UserRound,
} from "lucide-react";

import GenesEditor from "./GenesEditor";
import GeneInfoTooltip from "./GeneInfoTooltip";
import GeneIcon from "./GeneIcon";
import GeneStatistics from "./GeneStatistics";
import CopyColonistGenesModal, {
    type CopiedGeneAssignment,
    type SourceColonist,
} from "./CopyColonistGenesModal";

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
    geneTraits: {
        id: number;
        relationship: "FORCED" | "SUPPRESSED";
        trait: {
            id: number;
            name: string | null;
            defName: string;
        };
    }[];
    legacy: {
        id: number;
        name: string;
        color: string | null;
    } | null;
};

type GeneAssignment = {
    id: number;
    colonistId: number;
    geneId: number;
    geneType: GeneType;
    isActive: boolean;
    gene: Gene;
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

type GeneChange = {
    geneId: number;
    geneType: GeneType;
    name: string;
};

type GenesCardProps = {
    colonistId: number;
    genes: GeneAssignment[];
    availableGenes: Gene[];
    presets: GenePreset[];
    geneIdentityName: string | null;
    genePreset: {
        id: number;
        name: string;
        version: number;
    } | null;
    genePresetVersion: number | null;
    sourceColonists: SourceColonist[];
};

export default function GenesCard({
    colonistId,
    genes,
    availableGenes,
    presets,
    geneIdentityName,
    genePreset,
    genePresetVersion,
    sourceColonists,
}: GenesCardProps) {
    const router = useRouter();

    const [editing, setEditing] = useState(false);
    const [identityEditing, setIdentityEditing] = useState(false);
    const [identityDraft, setIdentityDraft] = useState("");
    const [savingIdentity, setSavingIdentity] = useState(false);
    const [identityError, setIdentityError] = useState<string | null>(null);

    const [presetModalOpened, setPresetModalOpened] = useState(false);
    const [search, setSearch] = useState("");
    const [selectedPreset, setSelectedPreset] =
        useState<GenePreset | null>(null);
    const [identityChoice, setIdentityChoice] =
        useState<boolean | null>(null);
    const [applying, setApplying] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [updateModalOpened, setUpdateModalOpened] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [updateError, setUpdateError] = useState<string | null>(null);

    const [detachModalOpened, setDetachModalOpened] = useState(false);
    const [detaching, setDetaching] = useState(false);
    const [detachError, setDetachError] = useState<string | null>(null);

    const [copyModalOpened, setCopyModalOpened] = useState(false);
    const [copying, setCopying] = useState(false);
    const [copyError, setCopyError] = useState<string | null>(null);

    const filteredPresets = useMemo(() => {
        const query = search.trim().toLowerCase();

        return presets.filter((preset) =>
            !query ||
            preset.name.toLowerCase().includes(query) ||
            preset.description?.toLowerCase().includes(query)
        );
    }, [presets, search]);

    if (editing) {
        return (
            <GenesEditor
                mode="edit"
                colonistId={colonistId}
                genes={genes}
                availableGenes={availableGenes}
                onClose={() => setEditing(false)}
            />
        );
    }

    const endogenes = genes.filter(
        (entry) => entry.geneType === "ENDOGENE"
    );

    const xenogenes = genes.filter(
        (entry) => entry.geneType === "XENOGENE"
    );

    const updateAvailable =
        genePreset !== null &&
        genePresetVersion !== null &&
        genePresetVersion < genePreset.version;

    function startIdentityEditing() {
        setIdentityDraft(geneIdentityName ?? "");
        setIdentityError(null);
        setIdentityEditing(true);
    }

    function cancelIdentityEditing() {
        setIdentityEditing(false);
        setIdentityDraft("");
        setIdentityError(null);
    }

    async function saveIdentity(name: string) {
        setSavingIdentity(true);
        setIdentityError(null);

        try {
            const response = await fetch(
                `/api/colonists/${colonistId}/genes/identity`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        geneIdentityName: name.trim() || null,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Failed to update genetic identity."
                );
            }

            setIdentityEditing(false);
            setIdentityDraft("");
            router.refresh();
        } catch (err) {
            setIdentityError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while updating the identity."
            );
        } finally {
            setSavingIdentity(false);
        }
    }

    const latestPreset = genePreset
        ? presets.find((preset) => preset.id === genePreset.id) ?? null
        : null;

    const currentAssignments = new Set(
        genes.map((entry) => `${entry.geneId}:${entry.geneType}`)
    );

    const latestAssignments = new Set(
        (latestPreset?.genes ?? []).map(
            (entry) => `${entry.geneId}:${entry.geneType}`
        )
    );

    const genesToAdd: GeneChange[] = (latestPreset?.genes ?? [])
        .filter(
            (entry) =>
                !currentAssignments.has(
                    `${entry.geneId}:${entry.geneType}`
                )
        )
        .map((entry) => ({
            geneId: entry.geneId,
            geneType: entry.geneType,
            name:
                availableGenes.find((gene) => gene.id === entry.geneId)
                    ?.name ?? `Unknown gene (${entry.geneId})`,
        }));

    const genesToRemove: GeneChange[] = genes
        .filter(
            (entry) =>
                !latestAssignments.has(
                    `${entry.geneId}:${entry.geneType}`
                )
        )
        .map((entry) => ({
            geneId: entry.geneId,
            geneType: entry.geneType,
            name: entry.gene.name,
        }));

    function closePresetModal() {
        setPresetModalOpened(false);
        setSelectedPreset(null);
        setIdentityChoice(null);
        setSearch("");
        setError(null);
    }

    async function applyPreset(
        preset: GenePreset,
        mode: "MERGE" | "REPLACE",
        updateIdentityName: boolean
    ) {
        setApplying(true);
        setError(null);

        try {
            const response = await fetch(
                `/api/colonists/${colonistId}/genes/apply-preset`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        presetId: preset.id,
                        mode,
                        updateIdentityName,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Failed to apply gene preset."
                );
            }

            closePresetModal();
            router.refresh();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while applying the preset."
            );
        } finally {
            setApplying(false);
        }
    }
    async function copyColonistGenes(
        importedGenes: CopiedGeneAssignment[],
        mode: "MERGE" | "REPLACE"
    ) {
        setCopying(true);
        setCopyError(null);

        try {
            let endogeneAssignments: {
                geneId: number;
                isActive: boolean;
            }[] = [];

            let xenogeneAssignments: {
                geneId: number;
                isActive: boolean;
            }[] = [];

            if (mode === "MERGE") {
                endogeneAssignments = genes
                    .filter((gene) => gene.geneType === "ENDOGENE")
                    .map((gene) => ({
                        geneId: gene.geneId,
                        isActive: gene.isActive,
                    }));

                xenogeneAssignments = genes
                    .filter((gene) => gene.geneType === "XENOGENE")
                    .map((gene) => ({
                        geneId: gene.geneId,
                        isActive: gene.isActive,
                    }));
            }

            for (const gene of importedGenes) {
                const target =
                    gene.geneType === "ENDOGENE"
                        ? endogeneAssignments
                        : xenogeneAssignments;

                if (!target.some((entry) => entry.geneId === gene.geneId)) {
                    target.push({
                        geneId: gene.geneId,
                        isActive: gene.isActive,
                    });
                }
            }

            const response = await fetch(
                `/api/colonists/${colonistId}/genes`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        endogenes: endogeneAssignments,
                        xenogenes: xenogeneAssignments,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Failed to copy colonist genes."
                );
            }

            setCopyModalOpened(false);
            router.refresh();
        } catch (err) {
            setCopyError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while copying genes."
            );
        } finally {
            setCopying(false);
        }
    }

    function selectPreset(preset: GenePreset) {
        setSelectedPreset(preset);
        setIdentityChoice(null);
        setError(null);
    }

    const needsIdentityConfirmation =
        selectedPreset !== null &&
        Boolean(geneIdentityName) &&
        geneIdentityName !== selectedPreset.name;

    function closeUpdateModal() {
        if (updating) return;

        setUpdateModalOpened(false);
        setUpdateError(null);
    }

    async function updatePreset(mode: "MERGE" | "REPLACE") {
        setUpdating(true);
        setUpdateError(null);

        try {
            const response = await fetch(
                `/api/colonists/${colonistId}/genes/update-preset`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ mode }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Failed to update gene preset."
                );
            }

            setUpdateModalOpened(false);
            router.refresh();
        } catch (err) {
            setUpdateError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while updating the preset."
            );
        } finally {
            setUpdating(false);
        }
    }

    async function detachPreset() {
        setDetaching(true);
        setDetachError(null);

        try {
            const response = await fetch(
                `/api/colonists/${colonistId}/genes/detach-preset`,
                {
                    method: "POST",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Failed to detach gene preset."
                );
            }

            setDetachModalOpened(false);
            router.refresh();
        } catch (err) {
            setDetachError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while detaching the preset."
            );
        } finally {
            setDetaching(false);
        }
    }

    return (
        <>
            <Card
                shadow="sm"
                padding="xl"
                radius="md"
                withBorder
                bg="#161616"
                style={{
                    borderColor: "#292929",
                }}
            >
                <Stack gap="xl">
                    {/* Header */}
                    <Group justify="space-between" align="flex-start">
                        <div>
                            <Title order={3}>Genes</Title>
                            <Text c="dimmed" size="sm" mt={2}>
                                This colonist's genes.
                            </Text>
                        </div>

                        <Group gap="xs">
                            <Tooltip label="Apply gene preset">
                                <ActionIcon
                                    variant="light"
                                    color="kisa"
                                    size="lg"
                                    radius="md"
                                    onClick={() => setPresetModalOpened(true)}
                                    aria-label="Apply gene preset"
                                >
                                    <BookMarked size={18} />
                                </ActionIcon>
                            </Tooltip>
                            <Tooltip label="Copy genes from colonist">
                                <Tooltip label="Copy genes from colonist">
                                    <ActionIcon
                                        variant="light"
                                        color="kisa"
                                        size="lg"
                                        radius="md"
                                        onClick={() => {
                                            setCopyError(null);
                                            setCopyModalOpened(true);
                                        }}
                                        aria-label="Copy genes from colonist"
                                    >
                                        <CopyPlus size={18} />
                                    </ActionIcon>
                                </Tooltip>
                            </Tooltip>

                            <Tooltip label="Edit genes">
                                <ActionIcon
                                    variant="subtle"
                                    color="kisa"
                                    size="lg"
                                    onClick={() => setEditing(true)}
                                    aria-label="Edit genes"
                                >
                                    <Pencil size={18} />
                                </ActionIcon>
                            </Tooltip>
                        </Group>
                    </Group>

                    {/* Genetic identity */}
                    <Card
                        padding="md"
                        radius="md"
                        withBorder
                        bg="#1B1B1B"
                        style={{
                            borderColor: "#292929",
                        }}
                    >
                        <Stack gap="xs">
                            <Group justify="space-between">
                                <Text size="sm" fw={600}>
                                    Genetic identity
                                </Text>

                                {!identityEditing && (
                                    <Tooltip label="Edit genetic identity">
                                        <ActionIcon
                                            variant="subtle"
                                            color="kisa"
                                            size="sm"
                                            onClick={startIdentityEditing}
                                            aria-label="Edit genetic identity"
                                        >
                                            <Pencil size={15} />
                                        </ActionIcon>
                                    </Tooltip>
                                )}
                            </Group>

                            {identityEditing ? (
                                <Stack gap="xs">
                                    <TextInput
                                        placeholder="Enter genetic identity..."
                                        value={identityDraft}
                                        onChange={(event) =>
                                            setIdentityDraft(
                                                event.currentTarget.value
                                            )
                                        }
                                        maxLength={100}
                                        autoFocus
                                        disabled={savingIdentity}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter") {
                                                saveIdentity(identityDraft);
                                            }

                                            if (event.key === "Escape") {
                                                cancelIdentityEditing();
                                            }
                                        }}
                                    />

                                    {identityError && (
                                        <Text size="xs" c="red">
                                            {identityError}
                                        </Text>
                                    )}

                                    <Group justify="space-between">
                                        <Group gap="xs">
                                            <Button
                                                size="xs"
                                                color="kisa"
                                                onClick={() =>
                                                    saveIdentity(identityDraft)
                                                }
                                                loading={savingIdentity}
                                            >
                                                Save
                                            </Button>

                                            <Button
                                                size="xs"
                                                variant="subtle"
                                                color="gray"
                                                onClick={cancelIdentityEditing}
                                                disabled={savingIdentity}
                                            >
                                                Cancel
                                            </Button>
                                        </Group>

                                        {geneIdentityName && (
                                            <Button
                                                size="xs"
                                                variant="subtle"
                                                color="red"
                                                leftSection={<X size={13} />}
                                                onClick={() => saveIdentity("")}
                                                loading={savingIdentity}
                                            >
                                                Clear identity
                                            </Button>
                                        )}
                                    </Group>
                                </Stack>
                            ) : (
                                <>
                                    <Group
                                        justify="space-between"
                                        align="center"
                                    >
                                        <div>
                                            <Title order={4}>
                                                {geneIdentityName ||
                                                    "No genetic identity"}
                                            </Title>

                                            {genePreset && (
                                                <Text
                                                    size="xs"
                                                    c="dimmed"
                                                    mt={4}
                                                >
                                                    Based on preset:{" "}
                                                    {genePreset.name}
                                                    {" · "}
                                                    Version{" "}
                                                    {genePresetVersion ?? "?"}
                                                </Text>
                                            )}

                                            {!genePreset && geneIdentityName && (
                                                <Text
                                                    size="xs"
                                                    c="dimmed"
                                                    mt={4}
                                                >
                                                    No associated preset
                                                </Text>
                                            )}
                                        </div>

                                        <Group gap="xs">
                                            {updateAvailable && (
                                                <Badge
                                                    color="orange"
                                                    variant="light"
                                                >
                                                    Update available
                                                </Badge>
                                            )}

                                            {genePreset && !updateAvailable && (
                                                <Badge
                                                    color="green"
                                                    variant="light"
                                                >
                                                    Up to date
                                                </Badge>
                                            )}
                                        </Group>
                                    </Group>

                                    {genePreset && (
                                        <Group gap="xs">
                                            {updateAvailable && (
                                                <Tooltip label="Review preset update">
                                                    <ActionIcon
                                                        variant="light"
                                                        color="kisa"
                                                        size="lg"
                                                        onClick={() => {
                                                            setUpdateError(null);
                                                            setUpdateModalOpened(true);
                                                        }}
                                                        aria-label="Review preset update"
                                                    >
                                                        <RefreshCw size={17} />
                                                    </ActionIcon>
                                                </Tooltip>
                                            )}

                                            <Tooltip label="Detach preset">
                                                <ActionIcon
                                                    variant="subtle"
                                                    color="red"
                                                    size="lg"
                                                    onClick={() => {
                                                        setDetachError(null);
                                                        setDetachModalOpened(true);
                                                    }}
                                                    aria-label="Detach preset"
                                                >
                                                    <Unlink size={17} />
                                                </ActionIcon>
                                            </Tooltip>
                                        </Group>
                                    )}
                                </>
                            )}
                        </Stack>
                    </Card>

                    {/* Endogenes */}
                    <Stack gap="sm">
                        <Group justify="space-between">
                            <Title order={4}>Endogenes</Title>
                            <Text size="xs" c="dimmed">
                                {endogenes.length}
                            </Text>
                        </Group>

                        <GeneGrid genes={endogenes} />
                    </Stack>

                    {/* Xenogenes */}
                    <Stack gap="sm">
                        <Group justify="space-between">
                            <Title order={4}>Xenogenes</Title>
                            <Text size="xs" c="dimmed">
                                {xenogenes.length}
                            </Text>
                        </Group>

                        <GeneGrid genes={xenogenes} />
                    </Stack>
                </Stack>
            </Card>
            {/* Combined gene statistics */}
            <GeneStatistics
                genes={genes
                    .filter((entry) => entry.isActive)
                    .map((entry) => entry.gene)}
            />

            {/* Apply preset modal */}
            <Modal
                opened={presetModalOpened}
                onClose={closePresetModal}
                title={
                    needsIdentityConfirmation
                        ? "Change genetic identity?"
                        : "Apply gene preset"
                }
                centered
                size="lg"
                closeOnClickOutside={!applying}
                closeOnEscape={!applying}
                styles={{
                    content: {
                        backgroundColor: "#161616",
                        border: "1px solid #292929",
                    },
                    header: {
                        backgroundColor: "#161616",
                    },
                }}
            >
                {selectedPreset ? (
                    <Stack gap="md">
                        <Card
                            padding="sm"
                            radius="md"
                            bg="#202020"
                            withBorder
                            style={{ borderColor: "#292929" }}
                        >
                            <Text size="xs" c="dimmed">
                                Selected preset
                            </Text>
                            <Text fw={600}>{selectedPreset.name}</Text>
                            <Text size="xs" c="dimmed">
                                {selectedPreset.genes.filter(
                                    (gene) => gene.geneType === "ENDOGENE"
                                ).length}{" "}
                                Endogenes ·{" "}
                                {selectedPreset.genes.filter(
                                    (gene) => gene.geneType === "XENOGENE"
                                ).length}{" "}
                                Xenogenes
                            </Text>
                        </Card>

                        {needsIdentityConfirmation &&
                            identityChoice === null ? (
                            <Stack gap="sm">
                                <Text size="sm">
                                    This colonist already has the genetic
                                    identity{" "}
                                    <Text span fw={600} c="kisa">
                                        {geneIdentityName}
                                    </Text>
                                    .
                                </Text>

                                <Text size="sm" c="dimmed">
                                    Would you like to keep the existing identity
                                    or change it to the preset's name?
                                </Text>

                                <Button
                                    color="kisa"
                                    variant="light"
                                    onClick={() => setIdentityChoice(false)}
                                >
                                    Keep {geneIdentityName}
                                </Button>

                                <Button
                                    color="kisa"
                                    variant="light"
                                    onClick={() => setIdentityChoice(true)}
                                >
                                    Use {selectedPreset.name}
                                </Button>
                            </Stack>
                        ) : (
                            <Stack gap="sm">
                                <Text size="sm" c="dimmed">
                                    Choose how to apply this preset to the colonist.
                                </Text>

                                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                                    <Stack gap="xs">
                                        <Button
                                            color="kisa"
                                            fullWidth
                                            onClick={() =>
                                                applyPreset(
                                                    selectedPreset,
                                                    "MERGE",
                                                    identityChoice === true
                                                )
                                            }
                                            loading={applying}
                                        >
                                            Merge genes
                                        </Button>

                                        <Text size="xs" c="dimmed">
                                            Adds the preset's genes while keeping all existing
                                            gene assignments.
                                        </Text>
                                    </Stack>

                                    <Stack gap="xs">
                                        <Button
                                            variant="light"
                                            color="red"
                                            fullWidth
                                            onClick={() =>
                                                applyPreset(
                                                    selectedPreset,
                                                    "REPLACE",
                                                    identityChoice === true
                                                )
                                            }
                                            loading={applying}
                                        >
                                            Replace all genes
                                        </Button>

                                        <Text size="xs" c="dimmed">
                                            Removes the colonist's existing assignments and
                                            replaces them with the preset's genes.
                                        </Text>
                                    </Stack>
                                </SimpleGrid>
                            </Stack>
                        )}

                        {error && (
                            <Text size="sm" c="red">
                                {error}
                            </Text>
                        )}

                        <Button
                            variant="subtle"
                            color="gray"
                            onClick={() => {
                                setSelectedPreset(null);
                                setIdentityChoice(null);
                            }}
                            disabled={applying}
                        >
                            <ArrowLeft size={14} /> Back to presets
                        </Button>
                    </Stack>
                ) : (
                    <Stack gap="md">
                        <Text size="sm" c="dimmed">
                            Choose a preset to add to this colonist's genes.
                            You can merge its genes or explicitly replace the
                            existing assignments.
                        </Text>

                        <TextInput
                            placeholder="Search presets..."
                            leftSection={<Search size={16} />}
                            value={search}
                            onChange={(event) =>
                                setSearch(event.currentTarget.value)
                            }
                        />

                        <Box>
                            {filteredPresets.length > 0 ? (
                                <Stack gap="xs">
                                    {filteredPresets.map((preset) => {
                                        const endogeneCount =
                                            preset.genes.filter(
                                                (gene) =>
                                                    gene.geneType ===
                                                    "ENDOGENE"
                                            ).length;

                                        const xenogeneCount =
                                            preset.genes.filter(
                                                (gene) =>
                                                    gene.geneType ===
                                                    "XENOGENE"
                                            ).length;

                                        return (
                                            <UnstyledButton
                                                key={preset.id}
                                                onClick={() =>
                                                    selectPreset(preset)
                                                }
                                                disabled={applying}
                                                style={{
                                                    width: "100%",
                                                    padding: 12,
                                                    borderRadius: 8,
                                                    backgroundColor: "#202020",
                                                    border: "1px solid #292929",
                                                }}
                                            >
                                                <Group justify="space-between">
                                                    <Group gap="sm">
                                                        <Dna
                                                            size={24}
                                                            color="#A47791"
                                                        />

                                                        <Stack gap={2}>
                                                            <Text
                                                                fw={600}
                                                                size="sm"
                                                            >
                                                                {preset.name}
                                                            </Text>

                                                            <Text
                                                                size="xs"
                                                                c="dimmed"
                                                            >
                                                                Version{" "}
                                                                {preset.version}
                                                            </Text>
                                                        </Stack>
                                                    </Group>

                                                    <Stack
                                                        gap={2}
                                                        align="flex-end"
                                                    >
                                                        <Text size="xs">
                                                            {endogeneCount} Endo
                                                        </Text>
                                                        <Text
                                                            size="xs"
                                                            c="dimmed"
                                                        >
                                                            {xenogeneCount} Xeno
                                                        </Text>
                                                    </Stack>
                                                </Group>

                                                {preset.description && (
                                                    <Text
                                                        size="xs"
                                                        c="dimmed"
                                                        mt="xs"
                                                        ta="left"
                                                        lineClamp={2}
                                                    >
                                                        {preset.description}
                                                    </Text>
                                                )}
                                            </UnstyledButton>
                                        );
                                    })}
                                </Stack>
                            ) : (
                                <Text
                                    size="sm"
                                    c="dimmed"
                                    ta="center"
                                    py="xl"
                                >
                                    No presets found.
                                </Text>
                            )}
                        </Box>

                        {error && (
                            <Text size="sm" c="red">
                                {error}
                            </Text>
                        )}

                        <Group justify="flex-end">
                            <Button
                                variant="subtle"
                                color="gray"
                                onClick={closePresetModal}
                            >
                                Cancel
                            </Button>
                        </Group>
                    </Stack>
                )}
            </Modal>

            <CopyColonistGenesModal
                opened={copyModalOpened}
                onClose={() => {
                    if (!copying) {
                        setCopyModalOpened(false);
                        setCopyError(null);
                    }
                }}
                colonists={sourceColonists}
                onApply={copyColonistGenes}
            />

            {copyError && (
                <Text size="sm" c="red">
                    {copyError}
                </Text>
            )}

            {/* Detach preset modal */}
            <Modal
                opened={detachModalOpened}
                onClose={() => {
                    if (!detaching) {
                        setDetachModalOpened(false);
                        setDetachError(null);
                    }
                }}
                title="Detach gene preset"
                centered
                size="md"
                closeOnClickOutside={!detaching}
                closeOnEscape={!detaching}
                styles={{
                    content: {
                        backgroundColor: "#161616",
                        border: "1px solid #292929",
                    },
                    header: {
                        backgroundColor: "#161616",
                    },
                }}
            >
                <Stack gap="md">
                    <Text size="sm">
                        Detach <Text span fw={600}>{genePreset?.name}</Text> from this
                        colonist?
                    </Text>

                    <Text size="sm" c="dimmed">
                        The colonist will keep all their current genes and genetic
                        identity. Only the association with this preset and its
                        version information will be removed.
                    </Text>

                    {detachError && (
                        <Text size="sm" c="red">
                            {detachError}
                        </Text>
                    )}

                    <Group justify="flex-end">
                        <Button
                            variant="subtle"
                            color="gray"
                            onClick={() => {
                                setDetachModalOpened(false);
                                setDetachError(null);
                            }}
                            disabled={detaching}
                        >
                            Cancel
                        </Button>

                        <Button
                            color="red"
                            onClick={detachPreset}
                            loading={detaching}
                        >
                            Detach preset
                        </Button>
                    </Group>
                </Stack>
            </Modal>

            {/* Update preset modal */}
            <Modal
                opened={updateModalOpened}
                onClose={closeUpdateModal}
                title="Update gene preset"
                centered
                size="lg"
                closeOnClickOutside={!updating}
                closeOnEscape={!updating}
                styles={{
                    content: {
                        backgroundColor: "#161616",
                        border: "1px solid #292929",
                    },
                    header: {
                        backgroundColor: "#161616",
                    },
                }}
            >
                {latestPreset ? (
                    <Stack gap="md">
                        <Card
                            padding="sm"
                            radius="md"
                            bg="#202020"
                            withBorder
                            style={{ borderColor: "#292929" }}
                        >
                            <Group justify="space-between">
                                <div>
                                    <Text size="xs" c="dimmed">
                                        {latestPreset.name}
                                    </Text>
                                    <Text fw={600}>
                                        Version {genePresetVersion ?? "?"}{" "}
                                        <Text span c="dimmed">
                                            →
                                        </Text>{" "}
                                        Version {latestPreset.version}
                                    </Text>
                                </div>

                                <Badge color="orange" variant="light">
                                    Update available
                                </Badge>
                            </Group>
                        </Card>

                        <Text size="sm" c="dimmed">
                            These are the differences between the colonist's
                            current genes and the latest version of the preset.
                        </Text>

                        <GeneChangeSection
                            title="Endogenes to add"
                            genes={genesToAdd.filter(
                                (gene) => gene.geneType === "ENDOGENE"
                            )}
                            icon="add"
                        />

                        <GeneChangeSection
                            title="Xenogenes to add"
                            genes={genesToAdd.filter(
                                (gene) => gene.geneType === "XENOGENE"
                            )}
                            icon="add"
                        />

                        <Divider color="#292929" />

                        <Text size="sm" fw={600}>
                            If you choose to replace
                        </Text>

                        <Text size="xs" c="dimmed">
                            These existing genes are not part of the latest
                            preset and would be removed by replacement. Merge
                            keeps them.
                        </Text>

                        <GeneChangeSection
                            title="Endogenes that would be removed"
                            genes={genesToRemove.filter(
                                (gene) => gene.geneType === "ENDOGENE"
                            )}
                            icon="remove"
                        />

                        <GeneChangeSection
                            title="Xenogenes that would be removed"
                            genes={genesToRemove.filter(
                                (gene) => gene.geneType === "XENOGENE"
                            )}
                            icon="remove"
                        />

                        {genesToAdd.length === 0 && (
                            <Text size="sm" c="dimmed">
                                No new genes need to be added. The latest
                                preset already matches the colonist's current
                                assignments.
                            </Text>
                        )}

                        {updateError && (
                            <Text size="sm" c="red">
                                {updateError}
                            </Text>
                        )}

                        <Divider color="#292929" />

                        <SimpleGrid
                            cols={{ base: 1, sm: 2 }}
                            spacing="sm"
                        >
                            <Stack gap="xs">
                                <Button
                                    color="kisa"
                                    fullWidth
                                    leftSection={<Plus size={16} />}
                                    onClick={() => updatePreset("MERGE")}
                                    loading={updating}
                                >
                                    Merge update
                                </Button>

                                <Text size="xs" c="dimmed">
                                    Adds missing genes and keeps every
                                    existing assignment. This is the
                                    recommended option.
                                </Text>
                            </Stack>

                            <Stack gap="xs">
                                <Button
                                    color="red"
                                    variant="light"
                                    fullWidth
                                    leftSection={<Minus size={16} />}
                                    onClick={() => updatePreset("REPLACE")}
                                    loading={updating}
                                >
                                    Replace with latest preset
                                </Button>

                                <Text size="xs" c="dimmed">
                                    Makes the colonist's gene assignments
                                    exactly match the latest preset,
                                    removing the extra genes listed above.
                                </Text>
                            </Stack>
                        </SimpleGrid>

                        <Group justify="flex-end">
                            <Button
                                variant="subtle"
                                color="gray"
                                onClick={closeUpdateModal}
                                disabled={updating}
                            >
                                Cancel
                            </Button>
                        </Group>
                    </Stack>
                ) : (
                    <Stack gap="md">
                        <Text size="sm" c="dimmed">
                            The associated preset could not be found in the
                            loaded preset list. Refresh the page and try again.
                        </Text>

                        <Button
                            variant="subtle"
                            color="gray"
                            onClick={closeUpdateModal}
                        >
                            Close
                        </Button>
                    </Stack>
                )}
            </Modal>
        </>
    );
}

function GeneChangeSection({
    title,
    genes,
    icon,
}: {
    title: string;
    genes: GeneChange[];
    icon: "add" | "remove";
}) {
    return (
        <Stack gap="xs">
            <Group justify="space-between">
                <Text size="sm" fw={600}>
                    {title}
                </Text>
                <Text size="xs" c="dimmed">
                    {genes.length}
                </Text>
            </Group>

            {genes.length > 0 ? (
                <Stack gap={4}>
                    {genes.map((gene) => (
                        <Group
                            key={`${gene.geneId}:${gene.geneType}`}
                            gap="xs"
                        >
                            {icon === "add" ? (
                                <Plus size={14} color="#69B578" />
                            ) : (
                                <Minus size={14} color="#E57373" />
                            )}
                            <Text size="sm">{gene.name}</Text>
                        </Group>
                    ))}
                </Stack>
            ) : (
                <Text size="xs" c="dimmed">
                    None
                </Text>
            )}
        </Stack>
    );
}


function GeneGrid({
    genes,
}: {
    genes: GeneAssignment[];
}) {
    if (genes.length === 0) {
        return (
            <Text size="sm" c="dimmed">
                No genes assigned.
            </Text>
        );
    }

    const sortedGenes = [...genes].sort((a, b) => {
        if (a.isActive !== b.isActive) {
            return a.isActive ? -1 : 1;
        }

        return a.gene.name.localeCompare(b.gene.name);
    });

    return (
        <SimpleGrid
            cols={{
                base: 4,
                xs: 5,
                sm: 7,
                md: 8,
            }}
            spacing="sm"
        >
            {sortedGenes.map((entry) => {
                const tileColor = entry.gene.legacy?.color ?? "#A0A0A0";
                const tooltipColor = entry.gene.legacy?.color ?? "#A47791";

                return (
                    <Stack key={entry.id} gap={4}>
                        <GeneInfoTooltip
                            gene={entry.gene}
                            accentColor={tooltipColor}
                        >
                            <Box
                                style={{
                                    minHeight: 116,
                                    borderRadius: 8,
                                    background: "#242424",
                                    border: `1px solid ${tileColor}99`,
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "flex-start",
                                    gap: 8,
                                    padding: "10px 6px",
                                    opacity: entry.isActive ? 1 : 0.35,
                                }}
                            >
                                <GeneIcon
                                    iconURL={entry.gene.iconURL}
                                    iconColor={entry.gene.iconColor}
                                    name={entry.gene.name}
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
                                        color: tileColor,
                                    }}
                                >
                                    {entry.gene.name}
                                </Text>
                            </Box>
                        </GeneInfoTooltip>

                        {!entry.isActive && (
                            <Badge
                                size="xs"
                                variant="light"
                                color="gray"
                                fullWidth
                            >
                                Suppressed
                            </Badge>
                        )}
                    </Stack>
                );
            })}
        </SimpleGrid>
    );
}

