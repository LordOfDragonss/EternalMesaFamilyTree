
import type { HighlightRecord, HighlightValuePart } from "./highlights-data";

type GeneType = "ENDOGENE" | "XENOGENE";

type GeneAssignment = {
    geneId: number;
    geneType: GeneType;
    isActive: boolean;
    gene: {
        id: number;
        defName: string;
        name: string;
    };
};

type GeneColonist = {
    id: number;
    firstName: string;
    nickname: string | null;
    lastName: string;
    legacy: { color: string | null } | null;
    imageURL: string | null;
    colonistGenes: GeneAssignment[];
};

type GeneEntry = {
    id: number;
    defName: string;
    name: string;
    colonists: GeneColonist[];
};

function getName(colonist: GeneColonist): string {
    const firstName = colonist.firstName.trim();
    const nickname = colonist.nickname?.trim();
    const lastName = colonist.lastName.trim();

    const name = nickname && nickname !== firstName
        ? `${firstName} "${nickname}"`
        : firstName;

    return `${name} ${lastName}`.trim();
}

function colonistPart(colonist: GeneColonist): HighlightValuePart {
    return {
        recordId: colonist.id,
        label: getName(colonist),
        href: `/colonists/${colonist.id}`,
        color: colonist.legacy?.color ?? null,
    };
}

function slugify(value: string): string {
    return value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function getGeneEntries(
    colonists: GeneColonist[],
    filter?: (assignment: GeneAssignment) => boolean,
): GeneEntry[] {
    const entries = new Map<number, GeneEntry>();

    for (const colonist of colonists) {
        const seenByColonist = new Set<number>();

        for (const assignment of colonist.colonistGenes) {
            if (filter && !filter(assignment)) continue;

            const gene = assignment.gene;

            // Count a gene only once per colonist, even if it is
            // assigned as both an Endogene and a Xenogene.
            if (seenByColonist.has(gene.id)) continue;
            seenByColonist.add(gene.id);

            const current = entries.get(gene.id);

            if (current) {
                current.colonists.push(colonist);
            } else {
                entries.set(gene.id, {
                    id: gene.id,
                    defName: gene.defName,
                    name: gene.name,
                    colonists: [colonist],
                });
            }
        }
    }

    return [...entries.values()];
}

function mostCommonGeneRecord(
    entries: GeneEntry[],
    options: {
        id: string;
        title: string;
        description: (gene: GeneEntry, count: number) => string;
    },
): HighlightRecord[] {
    if (entries.length === 0) return [];

    const highest = Math.max(
        ...entries.map((entry) => entry.colonists.length),
    );

    const winners = entries.filter(
        (entry) => entry.colonists.length === highest,
    );

    const singleWinner = winners.length === 1 ? winners[0] : null;

    return [
        {
            id: options.id,
            title: options.title,
            value: singleWinner
                ? singleWinner.name
                : `${winners.length} genes`,
            description: singleWinner
                ? options.description(singleWinner, highest)
                : `${winners.length} genes share the highest recorded frequency, with ${highest} colonists each.`,
            icon: "sparkles",
            ...(singleWinner
                ? {}
                : {
                    valueParts: winners.map((gene) => ({
                        label: gene.name,
                    })),
                }),
        },
    ];
}

function rareGeneRecords(
    entries: GeneEntry[],
    prefix: string,
    title: string,
): HighlightRecord[] {
    return entries
        .filter((entry) => entry.colonists.length === 1)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((entry) => ({
            id: `${prefix}-${slugify(entry.defName)}`,
            title,
            value: entry.name,
            description: "Assigned to exactly one recorded colonist.",
            icon: "sparkles",
            valueParts: entry.colonists.map(colonistPart),
        }));
}

function mostSuppressedGeneRecords(
    colonists: GeneColonist[],
): HighlightRecord[] {
    const counts = new Map<
        number,
        { gene: GeneAssignment["gene"]; count: number }
    >();

    for (const colonist of colonists) {
        for (const assignment of colonist.colonistGenes) {
            if (assignment.isActive) continue;

            const current = counts.get(assignment.geneId);

            counts.set(assignment.geneId, {
                gene: assignment.gene,
                count: (current?.count ?? 0) + 1,
            });
        }
    }

    if (counts.size === 0) return [];

    const highest = Math.max(
        ...[...counts.values()].map((entry) => entry.count),
    );

    const winners = [...counts.values()].filter(
        (entry) => entry.count === highest,
    );

    const singleWinner = winners.length === 1 ? winners[0] : null;

    return [
        {
            id: "most-suppressed-gene",
            title: "Most suppressed gene",
            value: singleWinner
                ? singleWinner.gene.name
                : `${winners.length} genes`,
            description: singleWinner
                ? `${singleWinner.gene.name} has been recorded as suppressed ${highest} times.`
                : `${winners.length} genes share the highest suppression count, with ${highest} suppressed assignments each.`,
            icon: "sparkles",
            ...(singleWinner
                ? {}
                : {
                    valueParts: winners.map((entry) => ({
                        label: entry.gene.name,
                    })),
                }),
        },
    ];
}

function mostActiveGeneRecords(
    colonists: GeneColonist[],
): HighlightRecord[] {
    const entries = getGeneEntries(
        colonists,
        (assignment) => assignment.isActive,
    );

    return mostCommonGeneRecord(entries, {
        id: "most-active-gene",
        title: "Most active gene",
        description: (gene, count) =>
            `${gene.name} is active on ${count} recorded colonists.`,
    });
}

function colonistCountRecords(
    colonists: GeneColonist[],
    options: {
        id: string;
        title: string;
        getCount: (colonist: GeneColonist) => number;
        description: (colonist: GeneColonist, count: number) => string;
    },
): HighlightRecord[] {
    if (colonists.length === 0) return [];

    const counts = colonists.map((colonist) => ({
        colonist,
        count: options.getCount(colonist),
    }));

    const highest = Math.max(
        0,
        ...counts.map((entry) => entry.count),
    );

    if (highest === 0) return [];

    const winners = counts.filter(
        (entry) => entry.count === highest,
    );

    const singleWinner = winners.length === 1 ? winners[0] : null;

    return [
        {
            id: options.id,
            title: options.title,
            value: singleWinner
                ? getName(singleWinner.colonist)
                : `${winners.length} colonists`,
            description: singleWinner
                ? options.description(singleWinner.colonist, highest)
                : `${winners.length} colonists share this record, with ${highest} gene assignments each.`,
            icon: "users",
            ...(singleWinner
                ? {
                    href: `/colonists/${singleWinner.colonist.id}`,
                    color: singleWinner.colonist.legacy?.color ?? null,
                    imageURL: singleWinner.colonist.imageURL ?? null,
                }
                : {
                    valueParts: winners.map(({ colonist }) =>
                        colonistPart(colonist),
                    ),
                }),
        },
    ];
}

export function getGeneDiscoveries(colonists: GeneColonist[]) {
    const allGenes = getGeneEntries(colonists);
    const endogenes = getGeneEntries(
        colonists,
        (assignment) => assignment.geneType === "ENDOGENE",
    );
    const xenogenes = getGeneEntries(
        colonists,
        (assignment) => assignment.geneType === "XENOGENE",
    );

    const geneRecords: HighlightRecord[] = [
        // Colonist genetic configurations
        ...colonistCountRecords(colonists, {
            id: "most-genes",
            title: "Most genes",
            getCount: (colonist) => colonist.colonistGenes.length,
            description: (colonist, count) =>
                `${getName(colonist)} has ${count} recorded gene assignments, including suppressed genes.`,
        }),

        // Most frequently assigned genes
        ...mostCommonGeneRecord(allGenes, {
            id: "most-common-gene",
            title: "Most common gene",
            description: (gene, count) =>
                `${gene.name} is assigned to ${count} recorded colonists.`,
        }),

        ...mostCommonGeneRecord(endogenes, {
            id: "most-common-endogene",
            title: "Most common Endogene",
            description: (gene, count) =>
                `${gene.name} is recorded as an Endogene on ${count} colonists.`,
        }),

        ...mostCommonGeneRecord(xenogenes, {
            id: "most-common-xenogene",
            title: "Most common Xenogene",
            description: (gene, count) =>
                `${gene.name} is recorded as a Xenogene on ${count} colonists.`,
        }),

        // Genes assigned to exactly one colonist
        ...rareGeneRecords(
            allGenes,
            "rarest-gene",
            "Rarest recorded gene",
        ),

        ...rareGeneRecords(
            endogenes,
            "rarest-endogene",
            "Rarest recorded Endogene",
        ),

        ...rareGeneRecords(
            xenogenes,
            "rarest-xenogene",
            "Rarest recorded Xenogene",
        ),

        // Active and suppressed assignments
        ...mostSuppressedGeneRecords(colonists),
        ...mostActiveGeneRecords(colonists),

        // Colonists with the most active or suppressed assignments
        ...colonistCountRecords(colonists, {
            id: "most-suppressed-colonist",
            title: "Most suppressed genes",
            getCount: (colonist) =>
                colonist.colonistGenes.filter(
                    (assignment) => !assignment.isActive,
                ).length,
            description: (colonist, count) =>
                `${getName(colonist)} has ${count} suppressed gene assignments.`,
        }),

        ...colonistCountRecords(colonists, {
            id: "most-genetically-active-colonist",
            title: "Most genetically active colonist",
            getCount: (colonist) =>
                colonist.colonistGenes.filter(
                    (assignment) => assignment.isActive,
                ).length,
            description: (colonist, count) =>
                `${getName(colonist)} has ${count} active gene assignments.`,
        }),
    ];

    return {
        geneRecords,
    };
}
