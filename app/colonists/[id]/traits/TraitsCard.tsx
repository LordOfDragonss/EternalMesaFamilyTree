
"use client";

import {
    ActionIcon,
    Card,
    Divider,
    Group,
    Select,
    SimpleGrid,
    Stack,
    Text,
    Title,
    Tooltip,
} from "@mantine/core";
import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatTraitDescription } from "@/app/lib/formatTraitDescription";

type Trait = {
    id: number;
    defName: string;
    name: string | null;
    description: string | null;
};

type ColonistTrait = {
    traitId: number;
    trait: Trait;
};

type ColonistGene = {
    gene: {
        name: string;
        geneTraits: {
            traitId: number;
            relationship: "FORCED" | "SUPPRESSED";
            trait: Trait;
        }[];
    };
};

type TraitCardProps = {
    colonistId: number;
    colonist: {
        firstName: string;
        nickname: string | null;
        gender: "Male" | "Female";
    };
    legacyColor: string | null;
    initialTraits: ColonistTrait[];
    colonistGenes: ColonistGene[];
    traits: Trait[];
};

export default function TraitCard({
    colonistId,
    colonist,
    legacyColor,
    initialTraits,
    colonistGenes,
    traits,
}: TraitCardProps) {
    const router = useRouter();

    const [selectedTrait, setSelectedTrait] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const geneGrantedTraits = new Map<number, {
        trait: Trait;
        sources: Set<string>;
    }>();


    for (const colonistGene of colonistGenes) {
        for (const geneTrait of colonistGene.gene.geneTraits) {
            if (geneTrait.relationship !== "FORCED") {
                continue;
            }

            const existing = geneGrantedTraits.get(geneTrait.traitId);

            if (existing) {
                existing.sources.add(colonistGene.gene.name);
            } else {
                geneGrantedTraits.set(geneTrait.traitId, {
                    trait: geneTrait.trait,
                    sources: new Set([colonistGene.gene.name]),
                });
            }
        }
    }

    const suppressedTraitIds = new Set<number>();

    for (const colonistGene of colonistGenes) {
        for (const geneTrait of colonistGene.gene.geneTraits) {
            if (geneTrait.relationship === "SUPPRESSED") {
                suppressedTraitIds.add(geneTrait.traitId);
            }
        }
    }

    const displayedTraits = new Map<number, {
        trait: Trait;
        isManual: boolean;
        isGeneGranted: boolean;
    }>();

    for (const colonistTrait of initialTraits) {
        displayedTraits.set(colonistTrait.traitId, {
            trait: colonistTrait.trait,
            isManual: true,
            isGeneGranted: geneGrantedTraits.has(colonistTrait.traitId),
        });
    }

    for (const [traitId, geneTrait] of geneGrantedTraits) {
        if (!displayedTraits.has(traitId)) {
            displayedTraits.set(traitId, {
                trait: geneTrait.trait,
                isManual: false,
                isGeneGranted: true,
            });
        }
    }

    const assignedTraitIds = new Set(
        initialTraits.map((colonistTrait) => colonistTrait.traitId)
    );

    const availableTraits = traits
        .filter(
            (trait) =>
                !assignedTraitIds.has(trait.id) &&
                !suppressedTraitIds.has(trait.id)
        )
        .map((trait) => ({
            value: trait.id.toString(),
            label: trait.name ?? trait.defName,
        }));

    const addTrait = async () => {
        if (!selectedTrait || loading) {
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(
                `/api/colonists/${colonistId}/traits`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        traitId: Number(selectedTrait),
                    }),
                }
            );

            if (!response.ok) {
                throw new Error("Failed to add trait.");
            }

            setSelectedTrait(null);
            router.refresh();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const removeTrait = async (traitId: number) => {
        if (loading) {
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(
                `/api/colonists/${colonistId}/traits/${traitId}`,
                {
                    method: "DELETE",
                }
            );

            if (!response.ok) {
                throw new Error("Failed to remove trait.");
            }

            router.refresh();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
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
            <Stack gap="md">
                <div>
                    <Title order={3}>Traits</Title>

                    <Text c="dimmed" size="sm" mt={2}>
                        Traits this colonist possesses.
                    </Text>
                </div>

                {displayedTraits.size === 0 ? (
                    <Text c="dimmed">
                        This colonist has no traits recorded.
                    </Text>
                ) : (
                    <SimpleGrid
                        cols={{
                            base: 1,
                            sm: 2,
                            md: 3,
                        }}
                        spacing="sm"
                    >
                        {Array.from(displayedTraits.entries()).map(
                            ([traitId, entry]) => {
                                const traitName =
                                    entry.trait.name ??
                                    entry.trait.defName;

                                return (
                                    <Tooltip
                                        key={traitId}
                                        label={
                                            <Stack gap={6}>
                                                <Text size="sm">
                                                    {entry.trait.description
                                                        ? formatTraitDescription(
                                                            entry.trait.description,
                                                            colonist,
                                                            legacyColor
                                                        )
                                                        : "No description available."}
                                                </Text>

                                                {entry.isGeneGranted && (
                                                    <>
                                                        <Divider color="#292929" />
                                                        <Text size="xs" c="kisa">
                                                            Granted by: {Array.from(
                                                                geneGrantedTraits.get(traitId)!.sources
                                                            ).join(", ")}
                                                        </Text>
                                                    </>
                                                )}
                                            </Stack>
                                        }
                                        multiline
                                        maw={320}
                                        withArrow
                                        color="#161616"
                                        styles={{
                                            tooltip: {
                                                border: "1px solid #292929",
                                            },
                                        }}
                                    >
                                        <Group
                                            gap="xs"
                                            justify="space-between"
                                            wrap="nowrap"
                                            style={{
                                                border: "1px solid #292929",
                                                borderRadius: 6,
                                                backgroundColor: "#1d1d1d",
                                                padding:
                                                    "0.65rem 0.75rem",
                                                minHeight: 44,
                                            }}
                                        >
                                            <Text
                                                size="sm"
                                                fw={500}
                                                c={
                                                    entry.isGeneGranted
                                                        ? "kisa"
                                                        : undefined
                                                }
                                                truncate
                                                style={{
                                                    minWidth: 0,
                                                }}
                                            >
                                                {traitName}
                                            </Text>

                                            {entry.isManual && (
                                                <ActionIcon
                                                    variant="subtle"
                                                    color="red"
                                                    size="sm"
                                                    onClick={() =>
                                                        removeTrait(traitId)
                                                    }
                                                    disabled={loading}
                                                >
                                                    <X size={14} />
                                                </ActionIcon>
                                            )}
                                        </Group>
                                    </Tooltip>
                                );
                            }
                        )}
                    </SimpleGrid>
                )}

                <Group align="flex-end">
                    <Select
                        searchable
                        clearable
                        data={availableTraits}
                        value={selectedTrait}
                        onChange={setSelectedTrait}
                        placeholder="Search traits..."
                        nothingFoundMessage="No traits found"
                        style={{ flex: 1 }}
                    />

                    <Tooltip label="Add trait">
                        <ActionIcon
                            variant="filled"
                            color="mesa"
                            size="lg"
                            onClick={addTrait}
                            disabled={!selectedTrait || loading}
                        >
                            <Plus size={18} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            </Stack>
        </Card>
    );
}
