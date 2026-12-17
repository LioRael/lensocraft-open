"use client";

import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";

import { licenseOptions } from "@/features/resource/filter-data";
import { useExploreFilters } from "@/features/resource/hooks/use-explore-filters";

import { FilterSection } from "./filter-section";
import type { ToggleState } from "./include-exclude-list";
import { IncludeExcludeList } from "./include-exclude-list";

const LicenseFilter = () => {
  const t = useTranslations("resource");
  const [filters, setFilters] = useExploreFilters();

  const defaultStates = useMemo(() => {
    const states: Record<string, ToggleState> = {};
    if (filters.license) {
      states[`license-${filters.license}`] = "include";
    }
    for (const license of filters.license_exclude ?? []) {
      states[`license-${license}`] = "exclude";
    }
    return states;
  }, [filters.license, filters.license_exclude]);

  const handleStatesChange = useCallback(
    (states: Record<string, ToggleState>) => {
      let include: string | null = null;
      const exclude: string[] = [];

      for (const [key, state] of Object.entries(states)) {
        const value = key.replace("license-", "");
        if (state === "include") {
          include = value;
        }
        if (state === "exclude") {
          exclude.push(value);
        }
      }

      setFilters({
        license: include,
        license_exclude: exclude.length > 0 ? exclude : null,
        offset: 0,
      });
    },
    [setFilters]
  );

  return (
    <FilterSection id="license" title={t("filters.license")}>
      <IncludeExcludeList
        defaultStates={defaultStates}
        key={`${filters.license ?? ""}|${filters.license_exclude?.join(",") ?? ""}`}
        onStatesChange={handleStatesChange}
      >
        <IncludeExcludeList.Group>
          {licenseOptions.map(({ key }) => {
            const label = t(`licenses.${key}`);
            return (
              <IncludeExcludeList.Item
                excludeLabel={t("filters.excludeLicense", { license: label })}
                id={`license-${key}`}
                key={key}
              >
                {label}
              </IncludeExcludeList.Item>
            );
          })}
        </IncludeExcludeList.Group>
      </IncludeExcludeList>
    </FilterSection>
  );
};

export { LicenseFilter };
