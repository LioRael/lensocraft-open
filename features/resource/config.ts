import type { LucideIcon } from "lucide-react";
import {
  Box,
  Brush,
  FileCode,
  Map as MapIcon,
  Package,
  Puzzle,
  Sparkles,
} from "lucide-react";

import type { ResourceType } from "./types";

type FilterType = "version" | "loader" | "category" | "license";

interface ResourceTypeConfig {
  icon: LucideIcon;
  accent: string;
  translationNamespace: string;
  filters: FilterType[];
  seo: {
    titleKey: string;
    descriptionKey: string;
  };
}

export const resourceTypeConfig: Record<ResourceType, ResourceTypeConfig> = {
  datapack: {
    accent: "text-cyan-500",
    filters: ["version", "category", "license"],
    icon: FileCode,
    seo: {
      descriptionKey: "seo.description",
      titleKey: "seo.title",
    },
    translationNamespace: "datapack",
  },
  map: {
    accent: "text-orange-500",
    filters: ["version", "category", "license"],
    icon: MapIcon,
    seo: {
      descriptionKey: "seo.description",
      titleKey: "seo.title",
    },
    translationNamespace: "map",
  },
  mod: {
    accent: "text-blue-500",
    filters: ["version", "loader", "category", "license"],
    icon: Box,
    seo: {
      descriptionKey: "seo.description",
      titleKey: "seo.title",
    },
    translationNamespace: "mod",
  },
  modpack: {
    accent: "text-rose-500",
    filters: ["version", "loader", "category", "license"],
    icon: Package,
    seo: {
      descriptionKey: "seo.description",
      titleKey: "seo.title",
    },
    translationNamespace: "modpack",
  },
  plugin: {
    accent: "text-emerald-500",
    filters: ["category", "version", "loader", "license"],
    icon: Puzzle,
    seo: {
      descriptionKey: "seo.description",
      titleKey: "seo.title",
    },
    translationNamespace: "plugin",
  },
  resourcepack: {
    accent: "text-purple-500",
    filters: ["version", "category", "license"],
    icon: Brush,
    seo: {
      descriptionKey: "seo.description",
      titleKey: "seo.title",
    },
    translationNamespace: "resourcepack",
  },
  shaderpack: {
    accent: "text-amber-500",
    filters: ["version", "loader", "license"],
    icon: Sparkles,
    seo: {
      descriptionKey: "seo.description",
      titleKey: "seo.title",
    },
    translationNamespace: "shaderpack",
  },
};

export type { FilterType };
