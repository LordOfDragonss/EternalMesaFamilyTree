
"use client";

import {
    Badge,
    Box,
    Divider,
    Group,
    SimpleGrid,
    Stack,
    Text,
    Title,
    Tooltip,
} from "@mantine/core";
import type { ReactNode } from "react";

type Gene = {
    name: string;
    description: string | null;
    category: string | null;
    source: string;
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

type GeneInfoTooltipProps = {
    gene: Gene;
    children: ReactNode;
    accentColor?: string;
};

export default function GeneInfoTooltip({
    gene,
    children,
    accentColor,
}: GeneInfoTooltipProps) {
    const forcedTraits = gene.geneTraits.filter(
        (entry) => entry.relationship === "FORCED"
    );

    const suppressedTraits = gene.geneTraits.filter(
        (entry) => entry.relationship === "SUPPRESSED"
    );

    return (
        <Tooltip
            label={
                <Stack gap="xs">
                    <Title order={5} c={accentColor ?? "kisa"}>
                        {gene.name}
                    </Title>

                    <Text size="sm" c="gray.3" style={{ whiteSpace: "normal" }}>
                        {gene.description || "No description available."}
                    </Text>
                    <Divider color="#383838" />
                    <Group gap={6}>
                        {gene.category && (
                            <Badge
                                size="xs"
                                variant="light"
                                color={accentColor ?? "kisa"}
                            >
                                {gene.category}
                            </Badge>
                        )}

                        <Badge
                            size="xs"
                            variant="light"
                            color={accentColor ?? "kisa"}
                        >
                            {gene.source}
                        </Badge>
                    </Group>

                    <Divider color="#383838" />

                    <SimpleGrid cols={3} spacing="xs">
                        <Box>
                            <Text size="xs" c="dimmed">
                                Metabolism
                            </Text>
                            <Text size="sm" fw={500}>
                                {gene.metabolism > 0 ? "+" : ""}
                                {gene.metabolism}
                            </Text>
                        </Box>

                        <Box>
                            <Text size="xs" c="dimmed">
                                Complexity
                            </Text>
                            <Text size="sm" fw={500}>
                                {gene.complexity}
                            </Text>
                        </Box>

                        <Box>
                            <Text size="xs" c="dimmed">
                                Archite cost
                            </Text>
                            <Text size="sm" fw={500}>
                                {gene.architeCost}
                            </Text>
                        </Box>
                    </SimpleGrid>

                    {(forcedTraits.length > 0 ||
                        suppressedTraits.length > 0) && (
                            <>
                                <Divider color="#383838" />

                                {forcedTraits.length > 0 && (
                                    <Stack gap={2}>
                                        <Text size="xs" fw={600} c="gray.4">
                                            Forced traits
                                        </Text>

                                        {forcedTraits.map((entry) => (
                                            <Text key={entry.id} size="sm">
                                                {entry.trait.name ||
                                                    entry.trait.defName}
                                            </Text>
                                        ))}
                                    </Stack>
                                )}

                                {suppressedTraits.length > 0 && (
                                    <Stack gap={2}>
                                        <Text size="xs" fw={600} c="gray.4">
                                            Suppressed traits
                                        </Text>

                                        {suppressedTraits.map((entry) => (
                                            <Text key={entry.id} size="sm">
                                                {entry.trait.name ||
                                                    entry.trait.defName}
                                            </Text>
                                        ))}
                                    </Stack>
                                )}
                            </>
                        )}
                </Stack>
            }
            position="top"
            withArrow
            multiline
            maw={320}
            openDelay={300}
            color="#161616"
            styles={{
                tooltip: {
                    border: "1px solid #292929",
                },
            }}
        >
            {children}
        </Tooltip>
    );
}
