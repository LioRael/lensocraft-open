"use client";

import {
  parseAsArrayOf,
  parseAsInteger,
  parseAsString,
  parseAsStringEnum,
  useQueryStates,
} from "nuqs";

const sortOptions = ["relevance", "downloads", "updated", "followers"] as const;
const viewModeOptions = ["list", "grid"] as const;

const filtersParsers = {
  categories: parseAsArrayOf(parseAsString).withDefault([]),
  categories_exclude: parseAsArrayOf(parseAsString).withDefault([]),
  game_id: parseAsStringEnum(["minecraft", "hytale"]).withDefault("minecraft"),
  game_versions: parseAsArrayOf(parseAsString).withDefault([]),
  game_versions_exclude: parseAsArrayOf(parseAsString).withDefault([]),
  license: parseAsString,
  license_exclude: parseAsArrayOf(parseAsString).withDefault([]),
  limit: parseAsInteger.withDefault(20),
  loaders: parseAsArrayOf(parseAsString).withDefault([]),
  loaders_exclude: parseAsArrayOf(parseAsString).withDefault([]),
  offset: parseAsInteger.withDefault(0),
  order: parseAsStringEnum(["asc", "desc"]).withDefault("desc"),
  q: parseAsString,
  server_types: parseAsArrayOf(parseAsString).withDefault([]),
  server_types_exclude: parseAsArrayOf(parseAsString).withDefault([]),
  shader_loaders: parseAsArrayOf(parseAsString).withDefault([]),
  shader_loaders_exclude: parseAsArrayOf(parseAsString).withDefault([]),
  sort: parseAsStringEnum([...sortOptions]).withDefault("relevance"),
  tags: parseAsArrayOf(parseAsString).withDefault([]),
  tags_exclude: parseAsArrayOf(parseAsString).withDefault([]),
  viewMode: parseAsStringEnum([...viewModeOptions]).withDefault("list"),
} as const;

const useExploreFilters = () =>
  useQueryStates(filtersParsers, {
    history: "replace",
  });

type ExploreFilterState = ReturnType<typeof useExploreFilters>[0];

export const exploreSortOptions = sortOptions;
export const exploreViewModeOptions = viewModeOptions;
export type { ExploreFilterState };
export { useExploreFilters };
