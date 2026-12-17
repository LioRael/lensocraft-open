"use client";

import {
  ArrowUpRight,
  Clock,
  Download,
  Heart,
  Shield,
  Sparkles,
  User,
} from "lucide-react";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useCallback, useMemo, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useExploreFilters } from "@/features/resource/hooks/use-explore-filters";
import { useExploreResources } from "@/features/resource/queries";
import type {
  ExploreParams,
  ExploreSortField,
  Resource,
  ResourceType,
} from "@/features/resource/types";

import {
  ResourceGridSkeleton,
  ResourceListSkeleton,
} from "./resource-list-skeleton";

const formatNumber = (num: number): string => {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toLocaleString();
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const getRelativeUnit = (diffDays: number): string => {
  if (diffDays < 7) {
    return `${diffDays}天前`;
  }
  if (diffDays < 30) {
    return `${Math.floor(diffDays / 7)}周前`;
  }
  if (diffDays < 365) {
    return `${Math.floor(diffDays / 30)}个月前`;
  }
  return `${Math.floor(diffDays / 365)}年前`;
};

const formatRelativeDate = (dateStr: string): string => {
  const diffDays = Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / MS_PER_DAY
  );
  if (diffDays === 0) {
    return "今天";
  }
  if (diffDays === 1) {
    return "昨天";
  }
  return getRelativeUnit(diffDays);
};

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

interface ResourceListProps {
  baseParams: ExploreParams;
  resourceType: ResourceType;
}

const accentMap: Record<ResourceType, string> = {
  datapack: "from-cyan-400/60 via-cyan-500/30 to-cyan-900/10",
  map: "from-orange-400/60 via-orange-500/30 to-orange-900/10",
  mod: "from-blue-400/60 via-blue-500/30 to-blue-900/10",
  modpack: "from-rose-400/60 via-rose-500/30 to-rose-900/10",
  plugin: "from-emerald-400/60 via-emerald-500/30 to-emerald-900/10",
  resourcepack: "from-purple-400/60 via-purple-500/30 to-purple-900/10",
  shaderpack: "from-amber-400/60 via-amber-500/30 to-amber-900/10",
};

const ResourceListItem = ({ resource }: { resource: Resource }) => {
  const t = useTranslations("resource");
  const accent = accentMap[resource.resource_type];
  const formattedDownloads = formatNumber(resource.downloads);
  const formattedFollowers = formatNumber(resource.followers);
  const formattedDate = resource.updated_at
    ? formatRelativeDate(resource.updated_at)
    : "-";
  const detailHref = `/${resource.owner.handle}/${resource.slug}` as Route;

  return (
    <div className="group grid-border-color border-b transition-colors hover:bg-muted/30">
      <div className="px-4 py-5 lg:px-6">
        <div className="flex gap-4">
          <Link className="shrink-0" href={detailHref}>
            <div
              className={`relative flex size-16 items-center justify-center rounded-xl bg-linear-to-br ${accent} ring-1 ring-black/5 dark:ring-white/10`}
            >
              <Sparkles className="size-6 text-foreground/80 drop-shadow-sm" />
            </div>
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    className="truncate font-semibold text-foreground transition-colors hover:text-primary"
                    href={detailHref}
                  >
                    {resource.name}
                  </Link>
                  <Badge
                    className="shrink-0 capitalize"
                    size="sm"
                    variant="outline"
                  >
                    {resource.resource_type}
                  </Badge>
                  {resource.license ? (
                    <Badge
                      className="hidden shrink-0 sm:inline-flex"
                      size="sm"
                      variant="secondary"
                    >
                      <Shield className="mr-1 size-3" />
                      {resource.license}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-2 text-muted-foreground text-sm leading-relaxed">
                  {resource.summary}
                </p>
              </div>
              <Button
                aria-label={t("common.cta")}
                className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                render={<Link href={detailHref} />}
                size="icon"
                variant="ghost"
              >
                <ArrowUpRight className="size-4" />
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs">
              <Link
                className="flex items-center gap-1.5 transition-colors hover:text-foreground"
                href={`/${resource.owner.handle}` as Route}
              >
                <User className="size-3.5" />
                <span>{resource.owner.name}</span>
              </Link>
              <span className="text-border">•</span>
              <div className="flex items-center gap-1.5">
                <Download className="size-3.5" />
                <span>{formattedDownloads}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Heart className="size-3.5" />
                <span>{formattedFollowers}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="size-3.5" />
                <span>{formattedDate}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ResourceGridItem = ({ resource }: { resource: Resource }) => {
  const t = useTranslations("resource");
  const accent = accentMap[resource.resource_type];
  const detailHref = `/${resource.owner.handle}/${resource.slug}` as Route;
  const formattedDownloads = formatNumber(resource.downloads);
  const formattedFollowers = formatNumber(resource.followers);

  return (
    <div className="group grid-border-color border-r border-b transition-colors hover:bg-muted/30">
      <div className="flex h-full flex-col p-4 lg:p-5">
        <div className="flex items-start gap-3">
          <Link className="shrink-0" href={detailHref}>
            <div
              className={`relative flex size-12 items-center justify-center rounded-lg bg-gradient-to-br ${accent} ring-1 ring-black/5 dark:ring-white/10`}
            >
              <Sparkles className="size-5 text-foreground/80 drop-shadow-sm" />
            </div>
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Link
                className="truncate font-semibold text-foreground text-sm transition-colors hover:text-primary"
                href={detailHref}
              >
                {resource.name}
              </Link>
              <Badge
                className="shrink-0 capitalize"
                size="sm"
                variant="outline"
              >
                {resource.resource_type}
              </Badge>
            </div>
            <Link
              className="mt-0.5 flex items-center gap-1 text-muted-foreground text-xs transition-colors hover:text-foreground"
              href={`/${resource.owner.handle}` as Route}
            >
              <User className="size-3" />
              <span className="truncate">{resource.owner.name}</span>
            </Link>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 flex-1 text-muted-foreground text-sm leading-relaxed">
          {resource.summary}
        </p>
        <div className="mt-3 flex items-center justify-between border-border/50 border-t pt-3">
          <div className="flex items-center gap-3 text-muted-foreground text-xs">
            <div className="flex items-center gap-1">
              <Download className="size-3.5" />
              <span>{formattedDownloads}</span>
            </div>
            <div className="flex items-center gap-1">
              <Heart className="size-3.5" />
              <span>{formattedFollowers}</span>
            </div>
          </div>
          <Button
            aria-label={t("common.cta")}
            className="size-7 opacity-0 transition-opacity group-hover:opacity-100"
            render={<Link href={detailHref} />}
            size="icon"
            variant="ghost"
          >
            <ArrowUpRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

const setExploreList = <K extends keyof ExploreParams>(
  next: ExploreParams,
  key: K,
  values?: string[] | null
) => {
  if (values && values.length > 0) {
    next[key] = values as ExploreParams[K];
  }
};

const setOptionalFilter = <K extends keyof ExploreParams>(
  next: ExploreParams,
  key: K,
  value: ExploreParams[K]
) => {
  if (value) {
    next[key] = value;
  }
};

const applyScalarFilters = (
  next: ExploreParams,
  filters: ReturnType<typeof useExploreFilters>[0]
) => {
  const trimmedQuery = filters.q?.trim();
  if (trimmedQuery) {
    next.q = trimmedQuery;
  }
  if (filters.sort) {
    next.sort = filters.sort as ExploreSortField;
  }
  setOptionalFilter(next, "order", filters.order ?? undefined);
  setOptionalFilter(next, "license", filters.license ?? undefined);
  if (filters.license_exclude && filters.license_exclude.length > 0) {
    next.license_exclude = filters.license_exclude;
  }
};

const applyListFilters = (
  next: ExploreParams,
  filters: ReturnType<typeof useExploreFilters>[0],
  resourceType: ResourceType
) => {
  setExploreList(next, "categories", filters.categories);
  setExploreList(next, "categories_exclude", filters.categories_exclude);
  setExploreList(next, "tags", filters.tags);
  setExploreList(next, "tags_exclude", filters.tags_exclude);
  setExploreList(next, "game_versions", filters.game_versions);
  setExploreList(next, "game_versions_exclude", filters.game_versions_exclude);
  const loaderKeys = getLoaderKeys(resourceType);
  setExploreList(next, loaderKeys.include, filters[loaderKeys.include]);
  setExploreList(next, loaderKeys.exclude, filters[loaderKeys.exclude]);
};

const buildExploreParams = (
  stableBase: ExploreParams,
  filters: ReturnType<typeof useExploreFilters>[0],
  resourceType: ResourceType
): ExploreParams => {
  const next: ExploreParams = {
    ...stableBase,
    game_id: filters.game_id,
    limit: filters.limit ?? stableBase.limit,
    offset: filters.offset ?? stableBase.offset,
    type: resourceType,
  };
  applyScalarFilters(next, filters);
  applyListFilters(next, filters, resourceType);
  return next;
};

const ResourceListContent = ({
  items,
  viewMode,
  emptyMessage,
}: {
  items: Resource[];
  viewMode: string;
  emptyMessage: string;
}) => {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  if (viewMode === "grid") {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3">
        {items.map((resource) => (
          <ResourceGridItem key={resource.id} resource={resource} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid">
      {items.map((resource) => (
        <ResourceListItem key={resource.id} resource={resource} />
      ))}
    </div>
  );
};

const useResourceListData = ({
  baseParams,
  resourceType,
}: ResourceListProps) => {
  const [filters] = useExploreFilters();
  const stableBase = useRef(baseParams).current;
  const params = useMemo(
    () => buildExploreParams(stableBase, filters, resourceType),
    [filters, resourceType, stableBase]
  );
  const { data, isError, isLoading, refetch } = useExploreResources(params);
  const t = useTranslations("resource");
  const viewMode = filters.viewMode ?? "list";
  const handleRetry = useCallback(() => refetch(), [refetch]);

  return { data, handleRetry, isError, isLoading, t, viewMode };
};

export const ResourceList = (props: ResourceListProps) => {
  const { data, handleRetry, isError, isLoading, t, viewMode } =
    useResourceListData(props);
  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-12" role="alert">
        <p>{t("empty.failed")}</p>
        <Button onClick={handleRetry} variant="outline">
          {t("empty.retry")}
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return viewMode === "grid" ? (
      <ResourceGridSkeleton count={6} />
    ) : (
      <ResourceListSkeleton count={8} />
    );
  }

  return (
    <ResourceListContent
      emptyMessage={t("empty.title")}
      items={data?.items ?? []}
      viewMode={viewMode}
    />
  );
};
