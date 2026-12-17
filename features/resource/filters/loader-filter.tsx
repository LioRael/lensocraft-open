"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";

import { getGameCatalog } from "@/features/resource/api";
import { resourceTypeConfig } from "@/features/resource/config";
import { loadersByType } from "@/features/resource/filter-data";
import { useExploreFilters } from "@/features/resource/hooks/use-explore-filters";
import type { ResourceType } from "@/features/resource/types";

import { FilterSection } from "./filter-section";
import type { ToggleState } from "./include-exclude-list";
import { IncludeExcludeList } from "./include-exclude-list";

const getLoaderKeys = (resourceType: ResourceType) => {
  if (resourceType === "plugin") {
    return {
      exclude: "server_types_exclude" as const,
      include: "server_types" as const,
    };
  }
  if (resourceType === "shaderpack") {
    return {
      exclude: "shader_loaders_exclude" as const,
      include: "shader_loaders" as const,
    };
  }
  return { exclude: "loaders_exclude" as const, include: "loaders" as const };
};

interface LoaderFilterProps {
  resourceType: ResourceType;
}

const useLoaderData = (resourceType: ResourceType) => {
  const [filters] = useExploreFilters();
  const { data: catalog } = useQuery({
    queryFn: () => getGameCatalog(filters.game_id),
    queryKey: ["game-catalog", filters.game_id],
    staleTime: 300_000,
  });
  const kind =
    (
      { plugin: "server", shaderpack: "shader" } as Partial<
        Record<ResourceType, string>
      >
    )[resourceType] ?? "loader";
  const loaderKeys = getLoaderKeys(resourceType);
  const loaderOptions = (loadersByType[resourceType] ?? []).filter((option) =>
    catalog?.compatibility.some(
      (item) => item.kind === kind && item.value === option.key
    )
  );
  return {
    hiddenLoaders: loaderOptions.slice(8),
    loaderKeys,
    loaderOptions,
    visibleLoaders: loaderOptions.slice(0, 8),
  };
};

const LoaderFilter = ({ resourceType }: LoaderFilterProps) => {
  const t = useTranslations("resource");
  const tResource = useTranslations(
    resourceTypeConfig[resourceType].translationNamespace
  );
  const [filters, setFilters] = useExploreFilters();
  const { hiddenLoaders, loaderKeys, loaderOptions, visibleLoaders } =
    useLoaderData(resourceType);

  const defaultStates = useMemo(() => {
    const states: Record<string, ToggleState> = {};
    for (const loader of filters[loaderKeys.include] ?? []) {
      states[`loader-${loader}`] = "include";
    }
    for (const loader of filters[loaderKeys.exclude] ?? []) {
      states[`loader-${loader}`] = "exclude";
    }
    return states;
  }, [filters, loaderKeys.exclude, loaderKeys.include]);

  const handleStatesChange = useCallback(
    (states: Record<string, ToggleState>) => {
      const include: string[] = [];
      const exclude: string[] = [];

      for (const [key, state] of Object.entries(states)) {
        const value = key.replace("loader-", "");
        if (state === "include") {
          include.push(value);
        }
        if (state === "exclude") {
          exclude.push(value);
        }
      }

      setFilters({
        [loaderKeys.include]: include.length > 0 ? include : null,
        [loaderKeys.exclude]: exclude.length > 0 ? exclude : null,
        offset: 0,
      });
    },
    [loaderKeys.exclude, loaderKeys.include, setFilters]
  );

  if (loaderOptions.length === 0) {
    return null;
  }

  return (
    <FilterSection id="loader" title={t("filters.loader")}>
      <IncludeExcludeList
        defaultStates={defaultStates}
        key={`${filters[loaderKeys.include]?.join(",") ?? ""}|${filters[loaderKeys.exclude]?.join(",") ?? ""}`}
        onStatesChange={handleStatesChange}
      >
        <IncludeExcludeList.Group>
          {visibleLoaders.map(({ key, icon }) => {
            const label = tResource(`filters.loaders.${key}`);
            return (
              <IncludeExcludeList.Item
                excludeLabel={t("filters.excludeLoader", { loader: label })}
                icon={icon}
                id={`loader-${key}`}
                key={key}
              >
                {label}
              </IncludeExcludeList.Item>
            );
          })}
        </IncludeExcludeList.Group>
        {hiddenLoaders.length > 0 && (
          <>
            <IncludeExcludeList.Collapsed>
              {hiddenLoaders.map(({ key, icon }) => {
                const label = tResource(`filters.loaders.${key}`);
                return (
                  <IncludeExcludeList.Item
                    excludeLabel={t("filters.excludeLoader", { loader: label })}
                    icon={icon}
                    id={`loader-${key}`}
                    key={key}
                  >
                    {label}
                  </IncludeExcludeList.Item>
                );
              })}
            </IncludeExcludeList.Collapsed>
            <IncludeExcludeList.Trigger
              showFewerLabel={t("filters.showFewer")}
              showMoreLabel={t("filters.showMore")}
            />
          </>
        )}
      </IncludeExcludeList>
    </FilterSection>
  );
};

export { LoaderFilter };
