"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";

import { getGameCatalog } from "@/features/resource/api";
import { useExploreFilters } from "@/features/resource/hooks/use-explore-filters";

import { FilterSection } from "./filter-section";
import { SearchableMultiSelect } from "./searchable-multi-select";

const VersionFilter = () => {
  const t = useTranslations("resource");
  const [filters, setFilters] = useExploreFilters();
  const { data: catalog } = useQuery({
    queryFn: () => getGameCatalog(filters.game_id),
    queryKey: ["game-catalog", filters.game_id],
    staleTime: 300_000,
  });
  const items = useMemo(
    () =>
      (catalog?.game_versions ?? []).map((version) => ({
        id: `version-${version}`,
        label: version,
      })),
    [catalog]
  );
  const defaultSelected = useMemo(
    () => (filters.game_versions ?? []).map((version) => `version-${version}`),
    [filters.game_versions]
  );

  const handleSelectionChange = useCallback(
    (selection: string[]) => {
      const versions = selection
        .map((id) => id.replace("version-", ""))
        .filter((version) => version.length > 0);
      setFilters({
        game_versions: versions.length > 0 ? versions : null,
        offset: 0,
      });
    },
    [setFilters]
  );

  return (
    <FilterSection id="versions" title={t("filters.gameVersion")}>
      <SearchableMultiSelect
        defaultSelected={defaultSelected}
        items={items}
        key={defaultSelected.join("|")}
        onSelectionChange={handleSelectionChange}
      >
        <SearchableMultiSelect.Search
          label={t("filters.searchVersionsLabel")}
          placeholder={t("filters.searchVersionsPlaceholder")}
        />
        <SearchableMultiSelect.List>
          <SearchableMultiSelect.Items
            noResults={
              <SearchableMultiSelect.Empty>
                {t("filters.noVersions")}
              </SearchableMultiSelect.Empty>
            }
          >
            {({ id, label }) => (
              <SearchableMultiSelect.Item id={id}>
                {label}
              </SearchableMultiSelect.Item>
            )}
          </SearchableMultiSelect.Items>
        </SearchableMultiSelect.List>
        <SearchableMultiSelect.ShowAll id="versions-show-all">
          {t("filters.showAllVersions")}
        </SearchableMultiSelect.ShowAll>
      </SearchableMultiSelect>
    </FilterSection>
  );
};

export { VersionFilter };
