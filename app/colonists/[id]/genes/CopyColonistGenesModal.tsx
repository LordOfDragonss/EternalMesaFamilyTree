"use client";

import {
    Avatar,
    Badge,
    Button,
    Card,
    Group,
    Modal,
    ScrollArea,
    Stack,
    Text,
    TextInput,
    UnstyledButton,
} from "@mantine/core";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";

export type SourceColonist = {
    id: number;
    firstName: string;
    nickname: string | null;
    lastName: string;
    imageURL: string | null;
    isDead: boolean;
    legacy: {
        name: string;
        color: string | null;
    } | null;
    colonistGenes: {
        geneId: number;
        geneType: "ENDOGENE" | "XENOGENE";
        isActive: boolean;
    }[];
};

export type CopiedGeneAssignment = {
    geneId: number;
    geneType: "ENDOGENE" | "XENOGENE";
    isActive: boolean;
};

export default function CopyColonistGenesModal({
    opened,
    onClose,
    colonists,
    onApply,
}: {
    opened: boolean;
    onClose: () => void;
    colonists: SourceColonist[];
    onApply: (
        assignments: CopiedGeneAssignment[],
        mode: "MERGE" | "REPLACE"
    ) => void;
}) {
    const [search, setSearch] = useState("");
    const [selected, setSelected] = useState<SourceColonist | null>(null);

    const filteredColonists = useMemo(() => {
        const query = search.trim().toLowerCase();

        return colonists.filter((colonist) => {
            const name = [
                colonist.firstName,
                colonist.nickname ? `"${colonist.nickname}"` : null,
                colonist.lastName,
            ]
                .filter(Boolean)
                .join(" ");

            return (
                !query ||
                name.toLowerCase().includes(query) ||
                colonist.legacy?.name.toLowerCase().includes(query)
            );
        });
    }, [colonists, search]);

    function close() {
        setSearch("");
        setSelected(null);
        onClose();
    }

    function apply(mode: "MERGE" | "REPLACE") {
        if (!selected) return;

        onApply(
            selected.colonistGenes.map((gene) => ({
                geneId: gene.geneId,
                geneType: gene.geneType,
                isActive: gene.isActive,
            })),
            mode
        );

        close();
    }

    return (
        <Modal
            opened={opened}
            onClose={close}
            title="Copy genes from colonist"
            centered
            size="lg"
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
                {selected ? (
                    <>
                        <Card
                            padding="sm"
                            radius="md"
                            bg="#202020"
                            withBorder
                            style={{ borderColor: "#292929" }}
                        >
                            <Group justify="space-between">
                                <Group gap="sm">
                                    <Avatar
                                        src={
                                            selected.imageURL
                                                ? `/api/images/${selected.imageURL}`
                                                : null
                                        }
                                        radius="md"
                                        size={48}
                                    >
                                        {selected.firstName[0]}
                                    </Avatar>

                                    <Stack gap={2}>
                                        <Text fw={600}>
                                            {selected.firstName}{" "}
                                            {selected.nickname
                                                ? `"${selected.nickname}" `
                                                : ""}
                                            {selected.lastName}
                                        </Text>

                                        {selected.legacy && (
                                            <Text
                                                size="xs"
                                                style={{
                                                    color:
                                                        selected.legacy.color ??
                                                        "#909090",
                                                }}
                                            >
                                                {selected.legacy.name}
                                            </Text>
                                        )}
                                    </Stack>
                                </Group>

                                <Badge color="kisa" variant="light">
                                    {selected.colonistGenes.length} genes
                                </Badge>
                            </Group>
                        </Card>

                        <Text size="sm" c="dimmed">
                            Choose how to copy this colonist's gene assignments.
                            Existing active and suppressed states will be preserved.
                        </Text>

                        <Button color="kisa" onClick={() => apply("MERGE")}>
                            Merge genes
                        </Button>

                        <Text size="xs" c="dimmed">
                            Adds genes that aren't already assigned. Existing
                            assignments are kept.
                        </Text>

                        <Button
                            color="red"
                            variant="light"
                            onClick={() => apply("REPLACE")}
                        >
                            Replace all genes
                        </Button>

                        <Text size="xs" c="dimmed">
                            Replaces all current assignments with this
                            colonist's genes.
                        </Text>

                        <Button
                            variant="subtle"
                            color="gray"
                            onClick={() => setSelected(null)}
                        >
                            Back to colonists
                        </Button>
                    </>
                ) : (
                    <>
                        <Text size="sm" c="dimmed">
                            Select a colonist to copy their genes from.
                        </Text>

                        <TextInput
                            placeholder="Search colonists..."
                            leftSection={<Search size={16} />}
                            value={search}
                            onChange={(event) =>
                                setSearch(event.currentTarget.value)
                            }
                        />

                        <ScrollArea h={420} offsetScrollbars>
                            <Stack gap="xs">
                                {filteredColonists.map((colonist) => {
                                    const endogenes =
                                        colonist.colonistGenes.filter(
                                            (gene) =>
                                                gene.geneType === "ENDOGENE"
                                        ).length;

                                    const xenogenes =
                                        colonist.colonistGenes.filter(
                                            (gene) =>
                                                gene.geneType === "XENOGENE"
                                        ).length;

                                    const colonistName = [
                                        colonist.firstName,
                                        colonist.nickname
                                            ? `"${colonist.nickname}"`
                                            : null,
                                        colonist.lastName,
                                    ]
                                        .filter(Boolean)
                                        .join(" ");

                                    return (
                                        <UnstyledButton
                                            key={colonist.id}
                                            onClick={() =>
                                                setSelected(colonist)
                                            }
                                            style={{
                                                padding: 10,
                                                borderRadius: 8,
                                                backgroundColor: "#202020",
                                                border: "1px solid #292929",
                                                width: "100%",
                                            }}
                                        >
                                            <Group wrap="nowrap">
                                                <Avatar
                                                    src={
                                                        colonist.imageURL
                                                            ? `/api/images/${colonist.imageURL}`
                                                            : null
                                                    }
                                                    radius="md"
                                                    size={48}
                                                >
                                                    {colonist.firstName[0]}
                                                </Avatar>

                                                <Stack
                                                    gap={2}
                                                    style={{ flex: 1 }}
                                                >
                                                    <Text fw={600} size="sm">
                                                        {colonistName}
                                                    </Text>

                                                    {colonist.legacy && (
                                                        <Text
                                                            size="xs"
                                                            style={{
                                                                color:
                                                                    colonist
                                                                        .legacy
                                                                        .color ??
                                                                    "#909090",
                                                            }}
                                                        >
                                                            {colonist.legacy.name}
                                                        </Text>
                                                    )}

                                                    <Text size="xs" c="dimmed">
                                                        {endogenes} Endo ·{" "}
                                                        {xenogenes} Xeno
                                                    </Text>
                                                </Stack>

                                                {colonist.isDead && (
                                                    <Badge
                                                        color="gray"
                                                        variant="light"
                                                    >
                                                        Deceased
                                                    </Badge>
                                                )}
                                            </Group>
                                        </UnstyledButton>
                                    );
                                })}

                                {filteredColonists.length === 0 && (
                                    <Text
                                        size="sm"
                                        c="dimmed"
                                        ta="center"
                                        py="xl"
                                    >
                                        No colonists found.
                                    </Text>
                                )}
                            </Stack>
                        </ScrollArea>

                        <Group justify="flex-end">
                            <Button
                                variant="subtle"
                                color="gray"
                                onClick={close}
                            >
                                Cancel
                            </Button>
                        </Group>
                    </>
                )}
            </Stack>
        </Modal>
    );
}