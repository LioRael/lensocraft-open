"use client";

import { Calendar, Package, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeamMembers, useTeamResources } from "@/features/team/queries";
import type { TeamDetail, TeamResource } from "@/features/team/types";
import { cn } from "@/lib/utils";

interface TeamOverviewProps {
  team: TeamDetail;
  className?: string;
}

const SKELETON_IDS = ["skeleton-1", "skeleton-2", "skeleton-3"];

const formatDate = (dateString: string): string =>
  new Date(dateString).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const ResourceCard = ({
  resource,
  teamSlug,
}: {
  resource: TeamResource;
  teamSlug: string;
}) => (
  <Link
    className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-accent"
    href={`/${teamSlug}/${resource.slug}`}
  >
    {resource.icon_url ? (
      <Image
        alt={resource.name}
        className="size-10 rounded-lg object-cover"
        height={40}
        src={resource.icon_url}
        width={40}
      />
    ) : (
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
        <Package className="size-5 text-muted-foreground" />
      </div>
    )}
    <div className="min-w-0 flex-1">
      <p className="truncate font-medium text-sm">{resource.name}</p>
      {resource.summary ? (
        <p className="line-clamp-1 text-muted-foreground text-xs">
          {resource.summary}
        </p>
      ) : null}
    </div>
    <Badge size="sm" variant="netural">
      {resource.resource_type}
    </Badge>
  </Link>
);

const LoadingSkeleton = () => (
  <div className="space-y-2">
    {SKELETON_IDS.map((id) => (
      <div className="flex items-center gap-3 p-2" key={id}>
        <Skeleton className="size-10 rounded-lg" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    ))}
  </div>
);

export const TeamOverview = ({ team, className }: TeamOverviewProps) => {
  const t = useTranslations("team.overview");
  const { members, isLoading: membersLoading } = useTeamMembers(
    team.slug,
    1,
    5
  );
  const { resources, isLoading: resourcesLoading } = useTeamResources(
    team.slug,
    1,
    5
  );

  return (
    <div className={cn("space-y-6", className)}>
      {/* Description */}
      {team.description ? (
        <div className="space-y-2">
          <h2 className="font-semibold text-sm">{t("about")}</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {team.description}
          </p>
        </div>
      ) : null}

      {/* Created date */}
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Calendar className="size-4" />
        <span>{t("created", { date: formatDate(team.created_at) })}</span>
      </div>

      {/* Recent Members */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-muted-foreground" />
              <CardTitle className="text-base">{t("recentMembers")}</CardTitle>
            </div>
            {team.member_count > 5 ? (
              <Link
                className="text-primary text-sm hover:underline"
                href={`/${team.slug}?tab=members`}
              >
                {t("viewAll")}
              </Link>
            ) : null}
          </div>
          <CardDescription>
            {t("memberCount", { count: team.member_count })}
          </CardDescription>
        </CardHeader>
        <div className="px-4 pb-4">
          {membersLoading ? <LoadingSkeleton /> : null}
          {!membersLoading && members.length > 0 ? (
            <div className="space-y-1">
              {/*{members.map((member) => (
                <MemberCard key={member.user_id} member={member} />
              ))}*/}
            </div>
          ) : null}
          {!membersLoading && members.length === 0 ? (
            <p className="py-4 text-center text-muted-foreground text-sm">
              {t("noMembers")}
            </p>
          ) : null}
        </div>
      </Card>

      {/* Recent Resources */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="size-4 text-muted-foreground" />
              <CardTitle className="text-base">
                {t("recentResources")}
              </CardTitle>
            </div>
            {team.resource_count > 5 ? (
              <Link
                className="text-primary text-sm hover:underline"
                href={`/${team.slug}?tab=resources`}
              >
                {t("viewAll")}
              </Link>
            ) : null}
          </div>
          <CardDescription>
            {t("resourceCount", { count: team.resource_count })}
          </CardDescription>
        </CardHeader>
        <div className="px-4 pb-4">
          {resourcesLoading ? <LoadingSkeleton /> : null}
          {!resourcesLoading && resources.length > 0 ? (
            <div className="space-y-1">
              {resources.map((resource) => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  teamSlug={team.slug}
                />
              ))}
            </div>
          ) : null}
          {!resourcesLoading && resources.length === 0 ? (
            <p className="py-4 text-center text-muted-foreground text-sm">
              {t("noResources")}
            </p>
          ) : null}
        </div>
      </Card>
    </div>
  );
};
