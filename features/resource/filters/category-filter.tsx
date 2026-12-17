"use client";

import { useTranslations } from "next-intl";
import { useCallback, useMemo } from "react";

import { useExploreFilters } from "@/features/resource/hooks/use-explore-filters";
import { getCategoryIcon } from "@/features/resource/icons";
import { useCategories } from "@/features/resource/queries";
import type { ResourceType } from "@/features/resource/types";

import { FilterSection } from "./filter-section";
import type { ToggleState } from "./include-exclude-list";
import { IncludeExcludeList } from "./include-exclude-list";

interface CategoryFilterProps {
  resourceType: ResourceType;
}

const CategoryFilter = ({ resourceType }: CategoryFilterProps) => {
  const t = useTranslations("resource");
  const [filters, setFilters] = useExploreFilters();
  const { data: categories } = useCategories(resourceType, filters.game_id);

  const visibleCategories = categories.slice(0, 8);
  const hiddenCategories = categories.slice(8);

  const defaultStates = useMemo(() => {
    const states: Record<string, ToggleState> = {};
    for (const category of filters.categories ?? []) {
      states[`category-${category}`] = "include";
    }
    for (const category of filters.categories_exclude ?? []) {
      states[`category-${category}`] = "exclude";
    }
    return states;
  }, [filters.categories, filters.categories_exclude]);

  const handleStatesChange = useCallback(
    (states: Record<string, ToggleState>) => {
      const include: string[] = [];
      const exclude: string[] = [];

      for (const [key, state] of Object.entries(states)) {
        const value = key.replace("category-", "");
        if (state === "include") {
          include.push(value);
        }
        if (state === "exclude") {
          exclude.push(value);
        }
      }

      setFilters({
        categories: include.length > 0 ? include : null,
        categories_exclude: exclude.length > 0 ? exclude : null,
        offset: 0,
      });
    },
    [setFilters]
  );

  if (categories.length === 0) {
    return null;
  }

  return (
    <FilterSection id="categories" title={t("filters.categories")}>
      <IncludeExcludeList
        defaultStates={defaultStates}
        key={`${filters.categories?.join(",") ?? ""}|${filters.categories_exclude?.join(",") ?? ""}`}
        onStatesChange={handleStatesChange}
      >
        <IncludeExcludeList.Group>
          {visibleCategories.map((category) => {
            const Icon = getCategoryIcon(category.icon);
            return (
              <IncludeExcludeList.Item
                excludeLabel={t("filters.excludeCategory", {
                  category: category.name,
                })}
                icon={Icon}
                id={`category-${category.slug}`}
                key={category.id}
              >
                {category.name}
              </IncludeExcludeList.Item>
            );
          })}
        </IncludeExcludeList.Group>
        {hiddenCategories.length > 0 && (
          <>
            <IncludeExcludeList.Collapsed>
              {hiddenCategories.map((category) => {
                const Icon = getCategoryIcon(category.icon);
                return (
                  <IncludeExcludeList.Item
                    excludeLabel={t("filters.excludeCategory", {
                      category: category.name,
                    })}
                    icon={Icon}
                    id={`category-${category.slug}`}
                    key={category.id}
                  >
                    {category.name}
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

export { CategoryFilter };
