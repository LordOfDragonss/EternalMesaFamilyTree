import type { SeedGeneDefinition } from "../genes";

export const characterEditor: SeedGeneDefinition[] = [
    // Body Size
    ...([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 30, 40].map((size) => ({
        defName: `CE_BodySize_${size}`,
        name: `Body size ${size}`,
        description: `Changes the pawn's size by ${size * 10 - 100}%.`,
        source: "Character Editor",
        category: "Special Body Size",
        iconURL: "",
        metabolism: 0,
        complexity: 1,
        architeCost: 0,
        traits: [],
    }))),
];