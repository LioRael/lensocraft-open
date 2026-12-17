"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import { RESOURCE_TYPES } from "@/features/resource/types";
import type { ResourceType } from "@/features/resource/types";
import { cn } from "@/lib/utils";

interface ResourceTypeSelectorProps {
  value?: ResourceType;
  onSelect: (type: ResourceType) => void;
}

const isResourceType = (value: string): value is ResourceType =>
  RESOURCE_TYPES.some((type) => type.id === value);

export const ResourceTypeSelector = ({
  value,
  onSelect,
}: ResourceTypeSelectorProps) => {
  const t = useTranslations("new.resource");
  const handleSelect = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      const selectedType = event.currentTarget.dataset.type;
      if (!selectedType || !isResourceType(selectedType)) {
        return;
      }
      onSelect(selectedType);
    },
    [onSelect]
  );

  return (
    <div className="flex flex-col gap-2.5">
      {RESOURCE_TYPES.map((type) => {
        const Icon = type.icon;
        const isSelected = value === type.id;

        return (
          <button
            className={cn(
              "group flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all",
              "hover:border-foreground/20 hover:bg-muted/50",
              isSelected
                ? "border-foreground/20 bg-muted/50 ring-2 ring-foreground/10"
                : "border-border"
            )}
            data-type={type.id}
            key={type.id}
            onClick={handleSelect}
            type="button"
          >
            <div
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-md border bg-linear-to-br text-white",
                type.accent
              )}
            >
              <Icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-sm">
                {t(`form.type.options.${type.id}`)}
              </div>
              <div className="text-muted-foreground text-xs">
                {t(`typeDescriptions.${type.id}`)}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
