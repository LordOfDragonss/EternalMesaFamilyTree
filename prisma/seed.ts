
import "dotenv/config";

import { prisma } from "../lib/prisma";

import { skillNames } from "./seed/skills";
import { expertiseDefinitions } from "./seed/expertises";
import { traits } from "./seed/traits";
import { genes } from "./seed/genes";

async function seedSkills() {
    for (const name of skillNames) {
        await prisma.skill.upsert({
            where: { name },
            update: {},
            create: { name },
        });
    }

    console.log(`Seeded ${skillNames.length} skills.`);
}

async function seedColonistSkills() {
    const skills = await prisma.skill.findMany({
        orderBy: {
            id: "asc",
        },
    });

    const colonists = await prisma.colonist.findMany();

    for (const colonist of colonists) {
        for (const skill of skills) {
            await prisma.colonistSkill.upsert({
                where: {
                    colonistId_skillId: {
                        colonistId: colonist.id,
                        skillId: skill.id,
                    },
                },
                update: {},
                create: {
                    colonistId: colonist.id,
                    skillId: skill.id,
                    level: 0,
                    passion: "None",
                    isKnown: true,
                },
            });
        }
    }

    console.log(
        `Seeded ${skills.length} skills for ${colonists.length} colonists.`
    );
}

async function seedExpertises() {
    for (const definition of expertiseDefinitions) {
        const skill = await prisma.skill.findUnique({
            where: {
                name: definition.skill,
            },
        });

        if (!skill) {
            throw new Error(
                `Skill "${definition.skill}" not found for expertise "${definition.name}".`
            );
        }

        const expertise = await prisma.expertise.upsert({
            where: {
                name: definition.name,
            },
            update: {
                skillId: skill.id,
                description: definition.description,
            },
            create: {
                skillId: skill.id,
                name: definition.name,
                description: definition.description,
            },
        });

        for (const effect of definition.effects) {
            await prisma.expertiseEffect.upsert({
                where: {
                    expertiseId_name: {
                        expertiseId: expertise.id,
                        name: effect.name,
                    },
                },
                update: {
                    value: effect.value,
                    unit: effect.unit,
                },
                create: {
                    expertiseId: expertise.id,
                    name: effect.name,
                    value: effect.value,
                    unit: effect.unit,
                },
            });
        }
    }

    console.log(
        `Seeded ${expertiseDefinitions.length} expertises.`
    );
}

async function seedTraits() {
    for (const trait of traits) {
        await prisma.trait.upsert({
            where: {
                defName: trait.defName,
            },
            update: {
                name: trait.name,
                description: trait.description,
            },
            create: {
                defName: trait.defName,
                name: trait.name,
                description: trait.description,
            },
        });
    }

    console.log(`Seeded ${traits.length} traits.`);
}

type SeedGene = {
    defName: string;
    source: string;
    iconURL: string;
    iconColor?: string | null;
};

function getGeneIconURL(gene: SeedGene): string {
    const drugTypes = [
        "AddictionImmune",
        "AddictionResistant",
        "AddictionSensitivity",
        "ChemicalDependency",
    ];

    // Drug-related genes
    for (const type of drugTypes) {
        if (gene.defName.startsWith(`${type}_`)) {
            const drug = gene.defName
                .slice(type.length + 1)
                .toLowerCase();

            return `genes/biotech/${type}_${drug}.png`;
        }
    }

    const skillTypes = [
        "PassionAdd",
        "PassionDrop",
        "Remarkable",
        "Poor",
        "Strong",
        "Terrible",
    ];

    // Skill-related genes
    for (const type of skillTypes) {
        let defName = gene.defName;

        // Aptitude genes use names such as AptitudePoor_Plants.
        if (defName.startsWith("Aptitude")) {
            defName = defName.slice("Aptitude".length);
        }

        if (defName.startsWith(`${type}_`)) {
            const skill = defName
                .slice(type.length + 1)
                .toLowerCase();

            return `genes/biotech/${type}_${skill}.png`;
        }
    }

    // Shared hair and skin color override icons.
    // These always use the Biotech folder, regardless of gene source.
    if (
        gene.iconURL === "UI/Icons/Genes/Gene_HairColor" ||
        gene.iconURL === "UI/Icons/Genes/Gene_SkinColorOverride"
    ) {
        const filename = gene.iconURL.split("/").pop();

        return `genes/biotech/${filename}.png`;
    }

    // Unique genes: use the original icon asset filename.
    if (gene.iconURL) {
        const filename = gene.iconURL
            .split("/")
            .pop()
            ?.replace(/\s+/g, "");

        if (filename) {
            const directories: Record<string, string> = {
                "Alpha Genes": "genes/alphaGenes",
                "Altered Carbon 2: ReSleeved": "genes/alteredCarbon",
                "Archotech Genetics": "genes/archotechGenetics",
                "Glowing eyes genes": "genes/glowingEyes",
                "ReSplice: Core": "genes/reSpliceCore",
                "Vanilla Races Expanded - Android": "genes/vreAndroid",
                "Vanilla Races Expanded - Archon": "genes/vreArchon",
                "Vanilla Races Expanded - Hussar": "genes/vreHussar",
            };

            const directory =
                directories[gene.source] ?? "genes/biotech";

            return `${directory}/${filename}.png`;
        }
    }

    return "";
}
async function seedGenes() {
    for (const gene of genes) {
        const geneRecord = await prisma.gene.upsert({
            where: {
                defName: gene.defName,
            },
            update: {
                name: gene.name,
                description: gene.description,
                source: gene.source,
                category: gene.category,
                iconURL: getGeneIconURL(gene),
                iconColor: gene.iconColor ?? null,
                metabolism: gene.metabolism,
                complexity: gene.complexity,
                architeCost: gene.architeCost,
            },
            create: {
                defName: gene.defName,
                name: gene.name,
                description: gene.description,
                source: gene.source,
                category: gene.category,
                iconURL: getGeneIconURL(gene),
                iconColor: gene.iconColor ?? null,
                metabolism: gene.metabolism,
                complexity: gene.complexity,
                architeCost: gene.architeCost,
            },
        });

        const traitLinks: {
            traitId: number;
            relationship: "FORCED" | "SUPPRESSED";
        }[] = [];

        for (const traitLink of gene.traits) {
            const trait = await prisma.trait.findUnique({
                where: {
                    defName: traitLink.defName,
                },
            });

            if (!trait) {
                throw new Error(
                    `Trait "${traitLink.defName}" not found for gene "${gene.defName}".`
                );
            }

            traitLinks.push({
                traitId: trait.id,
                relationship: traitLink.relationship,
            });
        }

        // Refresh this gene's trait relationships from the seed data.
        await prisma.geneTrait.deleteMany({
            where: {
                geneId: geneRecord.id,
            },
        });

        for (const traitLink of traitLinks) {
            await prisma.geneTrait.create({
                data: {
                    geneId: geneRecord.id,
                    traitId: traitLink.traitId,
                    relationship: traitLink.relationship,
                },
            });
        }
    }

    console.log(`Seeded ${genes.length} genes.`);
}

async function seedColonistGallery() {
    const colonists = await prisma.colonist.findMany({
        where: {
            imageURL: {
                not: null,
            },
        },
        select: {
            id: true,
            imageURL: true,
        },
    });

    let seeded = 0;
    let skipped = 0;

    for (const colonist of colonists) {
        if (!colonist.imageURL) {
            continue;
        }

        const existingImage =
            await prisma.colonistImage.findFirst({
                where: {
                    colonistId: colonist.id,
                    imageURL: colonist.imageURL,
                },
            });

        if (existingImage) {
            skipped++;
            continue;
        }

        await prisma.colonistImage.create({
            data: {
                colonistId: colonist.id,
                imageURL: colonist.imageURL,
                caption: "Primary portrait",
                order: 0,
            },
        });

        seeded++;
    }

    console.log(
        `Seeded ${seeded} primary portraits into colonist galleries. Skipped ${skipped} existing images.`
    );
}

async function main() {
    // await seedSkills();
    // await seedColonistSkills();
    // await seedExpertises();
    // await seedTraits();
    await seedGenes();
    // await seedColonistGallery();
}

main()
    .catch((error) => {
        console.error(error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
