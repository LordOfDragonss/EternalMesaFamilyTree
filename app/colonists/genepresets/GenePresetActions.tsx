
"use client";

import {
    ActionIcon,
    Group,
    Text,
    Tooltip,
} from "@mantine/core";
import { Copy, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type GenePresetActionsProps = {
    presetId: number;
    presetName: string;
};

export default function GenePresetActions({
    presetId,
    presetName,
}: GenePresetActionsProps) {
    const router = useRouter();
    const [loading, setLoading] = useState<"duplicate" | "delete" | null>(
        null
    );
    const [error, setError] = useState<string | null>(null);

    async function duplicatePreset() {
        setLoading("duplicate");
        setError(null);

        try {
            const response = await fetch(
                `/api/genepresets/${presetId}/duplicate`,
                {
                    method: "POST",
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to duplicate preset.");
            }

            router.refresh();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setLoading(null);
        }
    }

    async function deletePreset() {
        if (
            !window.confirm(
                `Delete "${presetName}"? Colonists using this preset will keep their genes and genetic identity, but will no longer be linked to the preset.`
            )
        ) {
            return;
        }

        setLoading("delete");
        setError(null);

        try {
            const response = await fetch(`/api/genepresets/${presetId}`, {
                method: "DELETE",
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to delete preset.");
            }

            router.refresh();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Something went wrong."
            );
        } finally {
            setLoading(null);
        }
    }

    return (
        <Group gap={4}>
            <Tooltip label="Duplicate preset">
                <ActionIcon
                    variant="subtle"
                    color="gray"
                    onClick={duplicatePreset}
                    loading={loading === "duplicate"}
                    disabled={loading !== null}
                    aria-label={`Duplicate ${presetName}`}
                >
                    <Copy size={17} />
                </ActionIcon>
            </Tooltip>

            <Tooltip label="Delete preset">
                <ActionIcon
                    variant="subtle"
                    color="red"
                    onClick={deletePreset}
                    loading={loading === "delete"}
                    disabled={loading !== null}
                    aria-label={`Delete ${presetName}`}
                >
                    <Trash2 size={17} />
                </ActionIcon>
            </Tooltip>

            {error && (
                <Text size="xs" c="red">
                    {error}
                </Text>
            )}
        </Group>
    );
}
