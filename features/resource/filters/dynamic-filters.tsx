"use client";

import type { FilterType } from "@/features/resource/config";
import { resourceTypeConfig } from "@/features/resource/config";
import type { ResourceType } from "@/features/resource/types";

import { CategoryFilter } from "./category-filter";
import { FilterSidebar } from "./filter-sidebar";
import { LicenseFilter } from "./license-filter";
import { LoaderFilter } from "./loader-filter";
import { VersionFilter } from "./version-filter";

type FilterRegistry = Record<
  FilterType,
  React.ComponentType<{ resourceType: ResourceType }> | React.ComponentType
>;

const filterRegistry: FilterRegistry = {
  category: CategoryFilter,
  license: LicenseFilter,
  loader: LoaderFilter,
  version: VersionFilter,
};

// Filters that require resourceType prop
const filtersWithResourceType = new Set<FilterType>(["loader", "category"]);

interface DynamicFiltersProps {
  resourceType: ResourceType;
}

const DynamicFilters = ({ resourceType }: DynamicFiltersProps) => {
  const config = resourceTypeConfig[resourceType];

  return (
    <FilterSidebar>
      {config.filters.map((filterKey) => {
        const FilterComponent = filterRegistry[filterKey];
        if (filtersWithResourceType.has(filterKey)) {
          const TypedFilter = FilterComponent as React.ComponentType<{
            resourceType: ResourceType;
          }>;
          return <TypedFilter key={filterKey} resourceType={resourceType} />;
        }
        const SimpleFilter = FilterComponent as React.ComponentType;
        return <SimpleFilter key={filterKey} />;
      })}
    </FilterSidebar>
  );
};

export { DynamicFilters };
