/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Alarm {
  id: string;
  time: string; // "HH:MM" 24h or 12h format
  period: "AM" | "PM" | "24H";
  label: string;
  enabled: boolean;
  repeat: number[]; // 0 = Sunday, 1 = Monday, etc. Empty means one-time alarm
  sound: string; // "digital", "retro", "zen", "melodic", "heavy"
  vibrate: boolean;
  snoozeCount: number;
}

export interface WorldClock {
  id: string;
  city: string;
  timezone: string;
  country: string;
}

export interface AlarmHistory {
  id: string;
  time: string;
  label: string;
  action: "dismissed" | "snoozed" | "missed";
  timestamp: string;
}

// GARDEN GAME TYPES
export type SeedRarity = "common" | "rare" | "legendary" | "mythical";

export interface SeedDef {
  id: string;
  name: string;
  rarity: SeedRarity;
  emoji: string;       // Sprout or seed representation
  plantEmoji: string;   // Medium stage representation (plant)
  treeEmoji: string;    // Final stage representation (tree/fruit)
  buyPrice: number;     // If purchased directly, or equivalent value
  sellPrice: number;    // Harvest value at stage 3
}

export interface InventoryItem {
  seedId: string;
  quantity: number;
}

export interface PlantedCrop {
  id: string;
  seedId: string;
  x: number;            // X coordinate in massive grassland map (e.g. 0 to 3000)
  y: number;            // Y coordinate in massive grassland map (e.g. 0 to 3000)
  stage: 1 | 2 | 3;     // 1 = Sprout 🌱, 2 = Plant 🌿, 3 = Tree 🌳
  plantedAt: string;    // timestamp
}
