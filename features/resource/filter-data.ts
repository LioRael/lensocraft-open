import {
  BadgeDollarSign,
  Banknote,
  Bird,
  Book,
  Boxes,
  BoxSelect,
  Bug,
  Compass,
  Cpu,
  FlipVertical,
  Gauge,
  GlassWater,
  Globe2,
  Hammer,
  Home,
  Joystick,
  Layers,
  MessageCircle,
  Monitor,
  Orbit,
  PawPrint,
  PlugZap,
  Rocket,
  Server,
  Settings2,
  Shield,
  Squirrel,
  Sword,
  Truck,
  UtensilsCrossed,
  Wand2,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { ResourceType } from "./types";

// Game versions - shared across all resource types
export const gameVersions = [
  "1.21.10",
  "1.21.9",
  "1.21.8",
  "1.21.7",
  "1.21.6",
  "1.21.5",
  "1.21.4",
  "1.21.3",
  "1.21.2",
] as const;

export interface FilterOption {
  key: string;
  icon: LucideIcon;
}

// Loader options by resource type
const modLoaders: FilterOption[] = [
  { icon: Wand2, key: "fabric" },
  { icon: Hammer, key: "forge" },
  { icon: Rocket, key: "neoforge" },
  { icon: Layers, key: "quilt" },
  { icon: BoxSelect, key: "babric" },
  { icon: Boxes, key: "btaBabric" },
  { icon: PlugZap, key: "javaAgent" },
  { icon: Shield, key: "legacyFabric" },
  { icon: Squirrel, key: "liteloader" },
  { icon: Boxes, key: "risugamiModloader" },
  { icon: BoxSelect, key: "nilloader" },
  { icon: Bird, key: "ornithe" },
  { icon: Orbit, key: "rift" },
];

const pluginLoaders: FilterOption[] = [
  { icon: Wand2, key: "bukkit" },
  { icon: Hammer, key: "folia" },
  { icon: Rocket, key: "paper" },
  { icon: Layers, key: "purpur" },
  { icon: Hammer, key: "spigot" },
  { icon: Boxes, key: "sponge" },
  { icon: Monitor, key: "bungeecord" },
  { icon: Server, key: "geyserExtension" },
  { icon: FlipVertical, key: "velocity" },
  { icon: GlassWater, key: "waterfall" },
];

const shaderLoaders: FilterOption[] = [
  { icon: Wand2, key: "iris" },
  { icon: Gauge, key: "optifine" },
];

export const loadersByType: Partial<Record<ResourceType, FilterOption[]>> = {
  mod: modLoaders,
  modpack: modLoaders,
  plugin: pluginLoaders,
  shaderpack: shaderLoaders,
};

// Categories - most are shared, but grouped by type for flexibility
const sharedCategories: FilterOption[] = [
  { icon: Compass, key: "adventure" },
  { icon: Bug, key: "cursed" },
  { icon: Home, key: "decoration" },
  { icon: Banknote, key: "economy" },
  { icon: Sword, key: "equipment" },
  { icon: UtensilsCrossed, key: "food" },
  { icon: Settings2, key: "gameMechanics" },
  { icon: Book, key: "library" },
  { icon: Wand2, key: "magic" },
  { icon: BadgeDollarSign, key: "management" },
  { icon: Joystick, key: "minigame" },
  { icon: PawPrint, key: "mobs" },
  { icon: Gauge, key: "optimization" },
  { icon: MessageCircle, key: "social" },
  { icon: Boxes, key: "storage" },
  { icon: Cpu, key: "technology" },
  { icon: Truck, key: "transportation" },
  { icon: Wrench, key: "utility" },
  { icon: Globe2, key: "worldGeneration" },
];

const mapCategories: FilterOption[] = [
  { icon: Compass, key: "adventure" },
  { icon: Sword, key: "survival" },
  { icon: Joystick, key: "minigame" },
  { icon: Truck, key: "parkour" },
  { icon: Settings2, key: "puzzle" },
  { icon: Bug, key: "horror" },
  { icon: Home, key: "building" },
  { icon: Sword, key: "pvp" },
];

const resourcepackCategories: FilterOption[] = [
  { icon: Globe2, key: "realistic" },
  { icon: BoxSelect, key: "simplistic" },
  { icon: Wand2, key: "themed" },
  { icon: Wrench, key: "utility" },
  { icon: Book, key: "font" },
  { icon: Monitor, key: "gui" },
  { icon: MessageCircle, key: "audio" },
];

export const categoriesByType: Partial<Record<ResourceType, FilterOption[]>> = {
  datapack: sharedCategories,
  map: mapCategories,
  mod: sharedCategories,
  modpack: sharedCategories,
  plugin: sharedCategories,
  resourcepack: resourcepackCategories,
};

// License options - shared across all
export const licenseOptions = [{ key: "openSource" }] as const;
