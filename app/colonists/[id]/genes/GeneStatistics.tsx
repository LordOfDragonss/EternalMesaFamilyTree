
import {
    Card,
    Group,
    Stack,
    Text,
    Title,
} from "@mantine/core";

type GeneStatsInput = {
    metabolism: number;
    complexity: number;
    architeCost: number;
};

export function calculateGeneStatistics(genes: GeneStatsInput[]) {
    return genes.reduce(
        (totals, gene) => ({
            metabolism: totals.metabolism + gene.metabolism,
            complexity: totals.complexity + gene.complexity,
            architeCost: totals.architeCost + gene.architeCost,
        }),
        {
            metabolism: 0,
            complexity: 0,
            architeCost: 0,
        }
    );
}

export default function GeneStatistics({
    genes,
}: {
    genes: GeneStatsInput[];
}) {
    const totals = calculateGeneStatistics(genes);

    return (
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
                    Combined gene statistics
                </Title>

                <Group grow align="flex-start">
                    <Stack gap={2}>
                        <Text size="xs" c="dimmed">
                            Metabolism
                        </Text>

                        <Text fw={600}>
                            {totals.metabolism > 0
                                ? `+${totals.metabolism}`
                                : totals.metabolism}
                        </Text>
                    </Stack>

                    <Stack gap={2}>
                        <Text size="xs" c="dimmed">
                            Complexity
                        </Text>

                        <Text fw={600}>
                            {totals.complexity}
                        </Text>
                    </Stack>

                    <Stack gap={2}>
                        <Text size="xs" c="dimmed">
                            Archite cost
                        </Text>

                        <Text fw={600}>
                            {totals.architeCost}
                        </Text>
                    </Stack>
                </Group>
            </Stack>
        </Card>
    );
}
