"use client";

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Package,
} from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeamResources } from "@/features/team/queries";
import type { TeamResource } from "@/features/team/types";
import { cn } from "@/lib/utils";

interface TeamResourcesProps {
  teamSlug: string;
  className?: string;
}

const PAGE_SIZE = 12;
const SKELETON_IDS = [
  "skeleton-1",
  "skeleton-2",
  "skeleton-3",
  "skeleton-4",
  "skeleton-5",
  "skeleton-6",
];

const formatNumber = (num: number): string => {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};

const resourceTypeColors: Record<string, string> = {
  datapack: "bg-cyan-500",
  map: "bg-orange-500",
  mod: "bg-blue-500",
  modpack: "bg-rose-500",
  plugin: "bg-emerald-500",
  resourcepack: "bg-purple-500",
  shaderpack: "bg-amber-500",
};

const ResourceCard = ({
  resource,
  teamSlug,
}: {
  resource: TeamResource;
  teamSlug: string;
}) => {
  const accentColor =
    resourceTypeColors[resource.resource_type] ?? "bg-primary";

  return (
    <Link
      className="group flex flex-col rounded-xl border bg-card p-4 transition-all hover:border-primary/50 hover:shadow-md"
      href={`/${teamSlug}/${resource.slug}`}
    >
      {/* Icon */}
      <div className="mb-3 flex items-start gap-3">
        <div
          className={cn(
            "relative size-12 shrink-0 overflow-hidden rounded-lg",
            accentColor
          )}
        >
          {resource.icon_url ? (
            <Image
              alt={resource.name}
              className="size-full object-cover"
              fill
              src={resource.icon_url}
            />
          ) : (
            <div className="flex size-full items-center justify-center">
              <Package className="size-6 text-white" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-sm group-hover:text-primary">
            {resource.name}
          </h3>
          <Badge className="mt-1" size="sm" variant="netural">
            {resource.resource_type}
          </Badge>
        </div>
      </div>

      {/* Summary */}
      {resource.summary ? (
        <p className="mb-3 line-clamp-2 flex-1 text-muted-foreground text-xs">
          {resource.summary}
        </p>
      ) : (
        <div className="mb-3 flex-1" />
      )}

      {/* Stats */}
      <div className="flex items-center gap-4 text-muted-foreground text-xs">
        <div className="flex items-center gap-1">
          <Download className="size-3.5" />
          <span>{formatNumber(resource.downloads)}</span>
        </div>
        <div className="flex items-center gap-1">
          <Heart className="size-3.5" />
          <span>{formatNumber(resource.followers)}</span>
        </div>
      </div>
    </Link>
  );
};

const LoadingSkeleton = () => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {SKELETON_IDS.map((id) => (
      <div className="rounded-xl border p-4" key={id}>
        <div className="mb-3 flex items-start gap-3">
          <Skeleton className="size-12 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
        <Skeleton className="mb-3 h-8 w-full" />
        <div className="flex gap-4">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-12" />
        </div>
      </div>
    ))}
  </div>
);

export const TeamResources = ({ teamSlug, className }: TeamResourcesProps) => {
  const t = useTranslations("team.resources");
  const [page, setPage] = useState(1);
  const { resources, total, isLoading } = useTeamResources(
    teamSlug,
    page,
    PAGE_SIZE
  );
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const handlePrevPage = useCallback(() => setPage((p) => p - 1), []);
  const handleNextPage = useCallback(() => setPage((p) => p + 1), []);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div>
        <h2 className="font-semibold text-lg">{t("title")}</h2>
        <p className="text-muted-foreground text-sm">
          {t("description", { count: total })}
        </p>
      </div>

      {/* Resource grid */}
      {isLoading ? <LoadingSkeleton /> : null}
      {!isLoading && resources.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource) => (
            <ResourceCard
              key={resource.id}
              resource={resource}
              teamSlug={teamSlug}
            />
          ))}
        </div>
      ) : null}
      {!isLoading && resources.length === 0 ? (
        <div className="rounded-lg border border-dashed py-12 text-center">
          <Package className="mx-auto mb-2 size-8 text-muted-foreground" />
          <p className="text-muted-foreground">{t("empty")}</p>
        </div>
      ) : null}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            disabled={page === 1}
            onClick={handlePrevPage}
            size="icon"
            variant="outline"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="px-2 text-sm">
            {page} / {totalPages}
          </span>
          <Button
            disabled={page === totalPages}
            onClick={handleNextPage}
            size="icon"
            variant="outline"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
};
