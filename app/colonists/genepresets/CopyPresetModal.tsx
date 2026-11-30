
"use client";

import {
    Avatar,
    ActionIcon,
    Badge,
    Group,
    Modal,
    ScrollArea,
    Stack,
    Text,
    TextInput,
    Tooltip,
    UnstyledButton,
} from "@mantine/core";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Search } from "lucide-react";

type Colonist = {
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
        id: number;
    }[];
};

type CopyPresetModalProps = {
    colonists: Colonist[];
};

export default function CopyPresetModal({
    colonists,
}: CopyPresetModalProps) {
    const router = useRouter();

    const [opened, setOpened] = useState(false);
    const [search, setSearch] = useState("");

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

    function selectColonist(colonistId: number) {
        router.push(
            `/colonists/genepresets/create?colonistId=${colonistId}`
        );
    }

    return (
        <>
            <Tooltip label="Create preset from colonist">
                <ActionIcon
                    onClick={() => setOpened(true)}
                    variant="filled"
                    color="kisa"
                    size="lg"
                    aria-label="Create preset from colonist"
                >
                    <Copy size={18} />
                </ActionIcon>
            </Tooltip>

            <Modal
                opened={opened}
                onClose={() => setOpened(false)}
                title="Create preset from colonist"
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
                    <Text size="sm" c="dimmed">
                        Choose a colonist whose genes you want to use as a starting point.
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
                                            selectColonist(colonist.id)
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

                                            <Stack gap={2} style={{ flex: 1 }}>
                                                <Text fw={600} size="sm">
                                                    {colonistName}
                                                </Text>

                                                {colonist.legacy && (
                                                    <Text
                                                        size="xs"
                                                        style={{
                                                            color:
                                                                colonist.legacy.color ??
                                                                "#909090",
                                                        }}
                                                    >
                                                        {colonist.legacy.name}
                                                    </Text>
                                                )}

                                                <Text size="xs" c="dimmed">
                                                    {colonist.colonistGenes.length}{" "}
                                                    {colonist.colonistGenes.length === 1
                                                        ? "gene"
                                                        : "genes"}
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
                </Stack>
            </Modal>
        </>
    );
}
