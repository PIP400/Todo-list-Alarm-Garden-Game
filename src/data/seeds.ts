/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SeedDef, SeedRarity } from "../types";

export const SEEDS_DB: SeedDef[] = [
  // === COMMON (20 Seeds) ===
  { id: "s-radish", name: "Dojo Radish", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🧅", buyPrice: 10, sellPrice: 25 },
  { id: "s-carrot", name: "Orange Carrot", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🥕", buyPrice: 12, sellPrice: 30 },
  { id: "s-lettuce", name: "Crisp Lettuce", rarity: "common", emoji: "🌱", plantEmoji: "🍀", treeEmoji: "🥬", buyPrice: 10, sellPrice: 24 },
  { id: "s-wheat", name: "Golden Wheat", rarity: "common", emoji: "🌱", plantEmoji: "🌾", treeEmoji: "🌾", buyPrice: 8, sellPrice: 20 },
  { id: "s-cabbage", name: "Dojo Cabbage", rarity: "common", emoji: "🌱", plantEmoji: "🍀", treeEmoji: "🥦", buyPrice: 15, sellPrice: 36 },
  { id: "s-onion", name: "Sweet Onion", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🧅", buyPrice: 12, sellPrice: 28 },
  { id: "s-tomato", name: "Plum Tomato", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍅", buyPrice: 15, sellPrice: 38 },
  { id: "s-potato", name: "Earth Potato", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🥔", buyPrice: 10, sellPrice: 26 },
  { id: "s-squash", name: "Butternut Squash", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🎃", buyPrice: 18, sellPrice: 42 },
  { id: "s-garlic", name: "White Garlic", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🧄", buyPrice: 14, sellPrice: 32 },
  { id: "s-beet", name: "Crimson Beet", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍠", buyPrice: 15, sellPrice: 35 },
  { id: "s-corn", name: "Sweet Corn", rarity: "common", emoji: "🌱", plantEmoji: "🌾", treeEmoji: "🌽", buyPrice: 16, sellPrice: 40 },
  { id: "s-pumpkin", name: "Autumn Pumpkin", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🎃", buyPrice: 20, sellPrice: 50 },
  { id: "s-cucumber", name: "Crisp Cucumber", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🥒", buyPrice: 14, sellPrice: 34 },
  { id: "s-eggplant", name: "Glossy Eggplant", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍆", buyPrice: 16, sellPrice: 40 },
  { id: "s-spinach", name: "Iron Spinach", rarity: "common", emoji: "🌱", plantEmoji: "🍀", treeEmoji: "🥬", buyPrice: 11, sellPrice: 27 },
  { id: "s-kale", name: "Curly Kale", rarity: "common", emoji: "🌱", plantEmoji: "🍀", treeEmoji: "🥬", buyPrice: 12, sellPrice: 30 },
  { id: "s-melon", name: "Water Cantaloupe", rarity: "common", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍈", buyPrice: 22, sellPrice: 55 },
  { id: "s-broccoli", name: "Forest Broccoli", rarity: "common", emoji: "🌱", plantEmoji: "🍀", treeEmoji: "🥦", buyPrice: 15, sellPrice: 37 },
  { id: "s-mushroom", name: "Brown Shroom", rarity: "common", emoji: "🌱", plantEmoji: "🍄", treeEmoji: "🍄", buyPrice: 10, sellPrice: 25 },

  // === RARE (15 Seeds) ===
  { id: "s-firestraw", name: "Fire Strawberry", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍓", buyPrice: 40, sellPrice: 120 },
  { id: "s-iceblue", name: "Ice Blueberry", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🫐", buyPrice: 40, sellPrice: 120 },
  { id: "s-goldginger", name: "Golden Ginger", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🫚", buyPrice: 45, sellPrice: 135 },
  { id: "s-neonorchid", name: "Neon Orchid", rarity: "rare", emoji: "🌱", plantEmoji: "🪴", treeEmoji: "🌸", buyPrice: 50, sellPrice: 150 },
  { id: "s-lunalotus", name: "Lunar Lotus", rarity: "rare", emoji: "🌱", plantEmoji: "🪴", treeEmoji: "🪷", buyPrice: 55, sellPrice: 165 },
  { id: "s-cosmicpepper", name: "Cosmic Pepper", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🌶️", buyPrice: 42, sellPrice: 125 },
  { id: "s-shadowgrape", name: "Shadow Grape", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍇", buyPrice: 48, sellPrice: 140 },
  { id: "s-solarsunflower", name: "Solar Sunflower", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🌻", buyPrice: 38, sellPrice: 115 },
  { id: "s-crystalrose", name: "Crystal Rose", rarity: "rare", emoji: "🌱", plantEmoji: "🪴", treeEmoji: "🌹", buyPrice: 60, sellPrice: 180 },
  { id: "s-rubypepper", name: "Ruby Habanero", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🌶️", buyPrice: 45, sellPrice: 130 },
  { id: "s-emeraldmelon", name: "Emerald Cantaloupe", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍉", buyPrice: 50, sellPrice: 160 },
  { id: "s-obsidianonion", name: "Obsidian Garlic", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🧄", buyPrice: 46, sellPrice: 138 },
  { id: "s-manabasil", name: "Mana Basil", rarity: "rare", emoji: "🌱", plantEmoji: "🍀", treeEmoji: "🌿", buyPrice: 35, sellPrice: 110 },
  { id: "s-astralpear", name: "Astral Pear", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍐", buyPrice: 52, sellPrice: 155 },
  { id: "s-ghostchili", name: "Ghost Chili", rarity: "rare", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🔥", buyPrice: 55, sellPrice: 170 },

  // === LEGENDARY (10 Seeds) ===
  { id: "s-yggdrasil", name: "Yggdrasil Acorn", rarity: "legendary", emoji: "🌱", plantEmoji: "🪵", treeEmoji: "🌳", buyPrice: 150, sellPrice: 550 },
  { id: "s-phoenixpeach", name: "Phoenix Peach", rarity: "legendary", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍑", buyPrice: 160, sellPrice: 600 },
  { id: "s-dragonbonsai", name: "Dragon Fruit Bonsai", rarity: "legendary", emoji: "🌱", plantEmoji: "🪴", treeEmoji: "🐉", buyPrice: 180, sellPrice: 680 },
  { id: "s-starshard", name: "Star Shard Flower", rarity: "legendary", emoji: "🌱", plantEmoji: "🪴", treeEmoji: "⭐", buyPrice: 200, sellPrice: 750 },
  { id: "s-elixirginseng", name: "Elixir Ginseng", rarity: "legendary", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍠", buyPrice: 140, sellPrice: 520 },
  { id: "s-rainbowtulip", name: "Rainbow Tulip", rarity: "legendary", emoji: "🌱", plantEmoji: "🪴", treeEmoji: "🌷", buyPrice: 150, sellPrice: 580 },
  { id: "s-gildedwalnut", name: "Gilded Walnut", rarity: "legendary", emoji: "🌱", plantEmoji: "🪵", treeEmoji: "🌰", buyPrice: 170, sellPrice: 640 },
  { id: "s-chronosclover", name: "Chronos Clover", rarity: "legendary", emoji: "🌱", plantEmoji: "🍀", treeEmoji: "🍀", buyPrice: 190, sellPrice: 720 },
  { id: "s-angelicplum", name: "Angelic Golden Plum", rarity: "legendary", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍍", buyPrice: 165, sellPrice: 620 },
  { id: "s-stormcitrus", name: "Storm Lemon", rarity: "legendary", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🍋", buyPrice: 155, sellPrice: 590 },

  // === MYTHICAL (5 Seeds) ===
  { id: "s-sakurajima", name: "Divine Sakurajima", rarity: "mythical", emoji: "🌱", plantEmoji: "🌲", treeEmoji: "🌸", buyPrice: 500, sellPrice: 2500 },
  { id: "s-voidstar", name: "Void Star-Root", rarity: "mythical", emoji: "🌱", plantEmoji: "🪵", treeEmoji: "🌀", buyPrice: 600, sellPrice: 3000 },
  { id: "s-singularity", name: "Cosmic Singularity Bean", rarity: "mythical", emoji: "🌱", plantEmoji: "🌿", treeEmoji: "🌌", buyPrice: 550, sellPrice: 2800 },
  { id: "s-amethyst", name: "Amethyst Archtree", rarity: "mythical", emoji: "🌱", plantEmoji: "🌵", treeEmoji: "💎", buyPrice: 650, sellPrice: 3200 },
  { id: "s-soulwillow", name: "Soul Willow Spore", rarity: "mythical", emoji: "🌱", plantEmoji: "🌴", treeEmoji: "👻", buyPrice: 700, sellPrice: 3500 }
];

export const getSeedById = (id: string): SeedDef | undefined => {
  return SEEDS_DB.find(s => s.id === id);
};
