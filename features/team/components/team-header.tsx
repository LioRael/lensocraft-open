"use client";

import { Ellipsis, Package, Settings, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { TeamDetail } from "@/features/team/types";
import { cn } from "@/lib/utils";

interface TeamHeaderProps {
  team: TeamDetail;
  className?: string;
}

const WHITESPACE_REGEX = /\s+/;

const getInitials = (name: string): string =>
  name
    .split(WHITESPACE_REGEX)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

const formatNumber = (num: number): string => {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};

export const TeamHeader = ({ team, className }: TeamHeaderProps) => {
  const t = useTranslations("team.header");

  return (
    <div
      className={cn("flex items-center gap-4 p-4 sm:gap-5 sm:p-6", className)}
    >
      {/* Avatar */}
      <Avatar className="size-14 rounded-xl sm:size-[72px]">
        {team.avatar_url ? (
          <AvatarImage alt={team.name} src={team.avatar_url} />
        ) : null}
        <AvatarFallback className="rounded-xl bg-primary text-lg text-primary-foreground sm:text-xl">
          {getInitials(team.name)}
        </AvatarFallback>
      </Avatar>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2">
        {/* Title & Description */}
        <div className="space-y-0.5">
          <h1 className="truncate font-bold text-base leading-tight sm:text-lg">
            {team.name}
          </h1>
          {team.description ? (
            <p className="line-clamp-2 text-muted-foreground text-xs sm:text-sm">
              {team.description}
            </p>
          ) : null}
        </div>

        {/* Stats */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-muted-foreground text-xs sm:gap-x-4 sm:text-sm">
          {/* Members */}
          <div className="flex items-center gap-1">
            <Users className="size-3.5 sm:size-4" />
            <span className="font-medium text-foreground">
              {formatNumber(team.member_count)}
            </span>
            <span className="hidden sm:inline">{t("members")}</span>
          </div>

          {/* Resources */}
          <div className="flex items-center gap-1">
            <Package className="size-3.5 sm:size-4" />
            <span className="font-medium text-foreground">
              {formatNumber(team.resource_count)}
            </span>
            <span className="hidden sm:inline">{t("resources")}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {team.permissions?.can_edit ? (
          <Button
            aria-label={t("settings")}
            className="hidden sm:inline-flex"
            render={<Link href={`/${team.slug}?tab=settings`} />}
            size="icon"
            variant="outline"
          >
            <Settings className="size-4" />
          </Button>
        ) : null}
        <Button aria-label={t("more")} size="icon-sm" variant="ghost">
          <Ellipsis className="size-4" />
        </Button>
      </div>
    </div>
  );
};
