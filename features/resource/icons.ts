import {
  Box,
  Brush,
  Building,
  Building2,
  Camera,
  Car,
  Castle,
  Coins,
  Compass,
  Cpu,
  Gamepad,
  Globe,
  Heart,
  Library,
  Lock,
  MessageCircle,
  Palette,
  PawPrint,
  Puzzle,
  Send,
  Shield,
  ShieldCheck,
  Smile,
  Sun,
  Swords,
  Tag,
  Trophy,
  Utensils,
  Wand,
  Wrench,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Map of icon names (from API) to Lucide icon components.
 * Used for rendering category icons dynamically.
 */
export const categoryIconMap: Record<string, LucideIcon> = {
  box: Box,
  brush: Brush,
  building: Building,
  "building-2": Building2,
  camera: Camera,
  car: Car,
  castle: Castle,
  coins: Coins,
  compass: Compass,
  cpu: Cpu,
  gamepad: Gamepad,
  globe: Globe,
  heart: Heart,
  library: Library,
  lock: Lock,
  "message-circle": MessageCircle,
  palette: Palette,
  paw: PawPrint,
  puzzle: Puzzle,
  send: Send,
  shield: Shield,
  "shield-check": ShieldCheck,
  smile: Smile,
  sun: Sun,
  swords: Swords,
  tag: Tag,
  trophy: Trophy,
  utensils: Utensils,
  wand: Wand,
  wrench: Wrench,
  zap: Zap,
};

/**
 * Get a Lucide icon component by name.
 * Falls back to Tag icon if the name is not found.
 */
export const getCategoryIcon = (iconName: string): LucideIcon =>
  categoryIconMap[iconName] ?? Tag;
