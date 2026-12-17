"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { ChevronsUpDownIcon, LayoutGrid, Rows, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { Select, SelectItem, SelectPopup } from "@/components/ui/select";
import { Toggle, ToggleGroup } from "@/components/ui/toggle-group";
import {
  exploreSortOptions,
  useExploreFilters,
} from "@/features/resource/hooks/use-explore-filters";
import type { GameId, ResourceType } from "@/features/resource/types";

import { ResourceGamePicker } from "./resource-game-picker";

type SortOption = (typeof exploreSortOptions)[number];
type ViewMode = "list" | "grid";

const viewOptions = ["10", "20", "50", "100"] as const;
type ViewOption = (typeof viewOptions)[number];

type SortLabels = Record<SortOption, string>;

interface ResourceToolbarProps {
  gameLabel: string;
  resourceType: ResourceType;
  searchLabel: string;
  searchPlaceholder: string;
  sortByLabel: string;
  sortLabels: SortLabels;
  viewLabel: string;
  viewDensityLabel: string;
  listLabel: string;
  gridLabel: string;
}

export const ResourceToolbar = ({
  gameLabel,
  resourceType,
  searchLabel,
  searchPlaceholder,
  sortByLabel,
  sortLabels,
  viewLabel,
  viewDensityLabel,
  listLabel,
  gridLabel,
}: ResourceToolbarProps) => {
  const [filters, setFilters] = useExploreFilters();
  const router = useRouter();
  const handleGameChange = useCallback(
    (value: GameId) => {
      if (
        value === "hytale" &&
        ["datapack", "shaderpack"].includes(resourceType)
      ) {
        router.push("/explore/mods?game_id=hytale");
        return;
      }
      setFilters({
        categories: null,
        categories_exclude: null,
        game_id: value,
        game_versions: null,
        game_versions_exclude: null,
        loaders: null,
        loaders_exclude: null,
        offset: 0,
        server_types: null,
        server_types_exclude: null,
        shader_loaders: null,
        shader_loaders_exclude: null,
      });
    },
    [router, resourceType, setFilters]
  );
  const view =
    (viewOptions.includes(filters.limit?.toString() as ViewOption)
      ? (filters.limit?.toString() as ViewOption)
      : null) ?? "20";

  const handleSearchChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const { value } = event.target;
      setFilters({
        offset: 0,
        q: value.length > 0 ? value : null,
      });
    },
    [setFilters]
  );

  const handleSortChange = useCallback(
    (value: SortOption | null) => {
      if (!value) {
        return;
      }
      const nextSort = value as SortOption;
      setFilters({
        offset: 0,
        sort: nextSort,
      });
    },
    [setFilters]
  );

  const handleViewChange = useCallback(
    (value: ViewOption | null) => {
      if (!value) {
        return;
      }
      const next = value as ViewOption;
      setFilters({
        limit: Number.parseInt(next, 10),
        offset: 0,
      });
    },
    [setFilters]
  );

  const handleDensityChange = useCallback(
    (values: string[]) => {
      const newMode = values[0] as ViewMode | undefined;
      if (newMode) {
        setFilters({ viewMode: newMode });
      }
    },
    [setFilters]
  );

  return (
    <div className="flex flex-col">
      <div className="border-b px-4 py-3">
        <ResourceGamePicker
          label={gameLabel}
          value={filters.game_id}
          onChange={handleGameChange}
        />
      </div>
      <div className="grid-border-color border-b px-2 lg:px-4">
        <InputGroup className="h-12 rounded-none! border-none! bg-transparent! shadow-none! ring-0! before:hidden">
          <InputGroupAddon>
            <InputGroupText>
              <Search className="size-5 opacity-70" strokeWidth={1.5} />
              <span className="sr-only text-lg">{searchLabel}</span>
            </InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            className="shadow-none!"
            onChange={handleSearchChange}
            placeholder={searchPlaceholder}
            value={filters.q ?? ""}
          />
        </InputGroup>
      </div>
      <div className="grid-border-color flex items-center justify-between gap-3 border-b px-2 py-4 lg:px-4">
        <div className="flex items-center gap-2">
          <Select
            onValueChange={handleSortChange}
            value={(filters.sort as SortOption) ?? "relevance"}
          >
            <SelectPrimitive.Trigger
              className="w-auto min-w-0 gap-1.5 border-none"
              render={<Button variant="ghost" />}
            >
              <span>{sortByLabel}</span>
              <span>
                {sortLabels[(filters.sort as SortOption) ?? "relevance"]}
              </span>
              <SelectPrimitive.Icon data-slot="select-icon">
                <ChevronsUpDownIcon className="-me-1 size-4 opacity-72" />
              </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
            <SelectPopup>
              {exploreSortOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {sortLabels[option]}
                </SelectItem>
              ))}
            </SelectPopup>
          </Select>
          <Select onValueChange={handleViewChange} value={view}>
            <SelectPrimitive.Trigger
              className="w-auto min-w-0 gap-1.5"
              render={<Button variant="ghost" />}
            >
              <span className="text-muted-foreground">{viewLabel}</span>
              <span>{view}</span>
              <SelectPrimitive.Icon data-slot="select-icon">
                <ChevronsUpDownIcon className="-me-1 size-4 opacity-72" />
              </SelectPrimitive.Icon>
            </SelectPrimitive.Trigger>
            <SelectPopup>
              {viewOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectPopup>
          </Select>
        </div>
        <ToggleGroup
          aria-label={viewDensityLabel}
          onValueChange={handleDensityChange}
          value={[filters.viewMode ?? "list"]}
        >
          <Toggle size="sm" value="list" variant="outline">
            <Rows className="size-4" />
            {listLabel}
          </Toggle>
          <Toggle size="sm" value="grid" variant="outline">
            <LayoutGrid className="size-4" />
            {gridLabel}
          </Toggle>
        </ToggleGroup>
      </div>
    </div>
  );
};
