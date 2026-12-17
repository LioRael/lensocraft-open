"use client";

import { Bookmark, Download, Ellipsis, Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import type { Resource } from "@/features/resource/types";
import { RESOURCE_TYPES } from "@/features/resource/types";
import { cn } from "@/lib/utils";

interface ResourceHeaderProps {
  resource: Resource;
  className?: string;
}

const accentColorMap: Record<string, string> = {
  datapack: "bg-cyan-500",
  map: "bg-orange-500",
  mod: "bg-blue-500",
  modpack: "bg-rose-500",
  plugin: "bg-emerald-500",
  resourcepack: "bg-purple-500",
  shaderpack: "bg-amber-500",
};

const formatNumber = (num: number): string => {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2)}M`;
  }
  if (num >= 1000) {
    return num.toLocaleString();
  }
  return num.toString();
};

export const ResourceHeader = ({
  resource,
  className,
}: ResourceHeaderProps) => {
  const t = useTranslations("resource.header");
  const resourceTypeConfig = RESOURCE_TYPES.find(
    (type) => type.id === resource.resource_type
  );
  const Icon = resourceTypeConfig?.icon;
  const accentColor = accentColorMap[resource.resource_type] ?? "bg-primary";

  return (
    <div className={cn("flex items-center gap-4 sm:gap-5", className)}>
      {/* Icon */}
      <div
        className={cn(
          "relative size-14 shrink-0 overflow-hidden rounded-lg sm:size-18",
          accentColor
        )}
      >
        {resource.icon_url ? (
          <Image
            alt={resource.name}
            className="size-full object-cover"
            height={72}
            src={resource.icon_url}
            width={72}
          />
        ) : null}
        {!resource.icon_url && Icon ? (
          <div className="flex size-full items-center justify-center">
            <Icon className="size-7 text-white sm:size-9" />
          </div>
        ) : null}
      </div>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2">
        {/* Title & Summary */}
        <div className="space-y-0.5">
          <h1 className="truncate font-bold text-base leading-tight sm:text-lg">
            {resource.name}
          </h1>
          <p className="line-clamp-2 text-muted-foreground text-xs sm:text-sm">
            {resource.summary}
          </p>
        </div>

        {/* Stats & Tags */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-muted-foreground text-xs sm:gap-x-4 sm:text-sm">
          {/* Downloads */}
          <div className="flex items-center gap-1">
            <Download className="size-3.5 sm:size-4" />
            <span className="font-medium text-foreground">
              {formatNumber(resource.downloads)}
            </span>
          </div>

          {/* Followers */}
          <div className="flex items-center gap-1">
            <Heart className="size-3.5 sm:size-4" />
            <span className="font-medium text-foreground">
              {formatNumber(resource.followers)}
            </span>
          </div>

          {/* Tags separator */}
          {/*<ChevronRight className="hidden size-3.5 text-muted-foreground/50 sm:block sm:size-4" />*/}

          {/* Tags */}
          {/*<div className="hidden flex-wrap items-center gap-1.5 sm:flex">
            <Badge size="sm" variant="netural">
              {resource.resource_type}
            </Badge>
            {resource.license ? (
              <Badge size="sm" variant="netural">
                {resource.license}
              </Badge>
            ) : null}
          </div>*/}
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <Button className="hidden sm:inline-flex" variant="default">
          <Download className="size-4" />
          {t("download")}
        </Button>
        <Button className="sm:hidden" size="icon-sm" variant="default">
          <Download className="size-4" />
          <span className="sr-only">{t("download")}</span>
        </Button>
        <Button
          aria-label={t("follow")}
          className="hidden sm:inline-flex"
          size="icon"
          variant="outline"
        >
          <Heart className="size-4" />
        </Button>
        <Button
          aria-label={t("bookmark")}
          className="hidden sm:inline-flex"
          size="icon"
          variant="outline"
        >
          <Bookmark className="size-4" />
        </Button>
        <Button aria-label={t("more")} size="icon-sm" variant="ghost">
          <Ellipsis className="size-4" />
        </Button>
      </div>
    </div>
  );
};
