"use client";

import { ChevronLeft, ChevronRight, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeamMembers } from "@/features/team/queries";
import type { TeamPermission } from "@/features/team/types";
import { cn } from "@/lib/utils";

import { TeamInviteForm } from "./team-invite-form";
import { TeamMemberRow } from "./team-member-row";

interface TeamMembersProps {
  teamSlug: string;
  permissions: TeamPermission | null;
  className?: string;
}

const PAGE_SIZE = 20;

const LoadingSkeleton = () => {
  const skeletonIds = [
    "skeleton-1",
    "skeleton-2",
    "skeleton-3",
    "skeleton-4",
    "skeleton-5",
  ];
  return (
    <div className="space-y-3">
      {skeletonIds.map((id) => (
        <div className="flex items-center gap-4 rounded-lg border p-4" key={id}>
          <Skeleton className="size-12 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
};

const useInviteVisibility = () => {
  const [inviting, setInviting] = useState(false);
  const handleInvite = useCallback(() => setInviting(true), []);
  const handleCloseInvite = useCallback(() => setInviting(false), []);
  return { handleCloseInvite, handleInvite, inviting };
};

export const TeamMembers = ({
  teamSlug,
  permissions,
  className,
}: TeamMembersProps) => {
  const t = useTranslations("team.members");
  const [page, setPage] = useState(1);
  const { inviting, handleInvite, handleCloseInvite } = useInviteVisibility();
  const { members, total, isLoading } = useTeamMembers(
    teamSlug,
    page,
    PAGE_SIZE
  );
  const canInvite =
    (permissions?.can_invite ?? false) &&
    process.env.NEXT_PUBLIC_TEAM_INVITES_ENABLED !== "false";
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const handlePrevPage = useCallback(() => setPage((p) => p - 1), []);
  const handleNextPage = useCallback(() => setPage((p) => p + 1), []);

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-lg">{t("title")}</h2>
          <p className="text-muted-foreground text-sm">
            {t("description", { count: total })}
          </p>
        </div>
        {canInvite ? (
          <Button size="sm" onClick={handleInvite}>
            <UserPlus className="mr-2 size-4" />
            {t("invite")}
          </Button>
        ) : null}
      </div>

      {inviting ? (
        <TeamInviteForm
          teamSlug={teamSlug}
          onSuccess={handleCloseInvite}
          onSkip={handleCloseInvite}
          onCancel={handleCloseInvite}
        />
      ) : null}
      {/* Member list */}
      {isLoading ? <LoadingSkeleton /> : null}
      {!isLoading && members.length > 0 ? (
        <div className="space-y-3">
          {members.map((member) => (
            <TeamMemberRow
              key={member.user_id}
              member={member}
              teamSlug={teamSlug}
              canManage={permissions?.can_manage_members ?? false}
            />
          ))}
        </div>
      ) : null}
      {!isLoading && members.length === 0 ? (
        <div className="rounded-lg border border-dashed py-12 text-center">
          <p className="text-muted-foreground">{t("empty")}</p>
        </div>
      ) : null}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            disabled={page === 1}
            onClick={handlePrevPage}
            size="icon-sm"
            variant="outline"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="text-muted-foreground text-sm">
            {t("pagination", { page, total: totalPages })}
          </span>
          <Button
            disabled={page === totalPages}
            onClick={handleNextPage}
            size="icon-sm"
            variant="outline"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
};
