"use client";
import { useTranslations } from "next-intl";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { useRemoveTeamMember } from "@/features/team/queries";
import type { TeamMember } from "@/features/team/types";
export const TeamMemberRow = ({
  member,
  teamSlug,
  canManage,
}: {
  member: TeamMember;
  teamSlug: string;
  canManage: boolean;
}) => {
  const t = useTranslations("team.members");
  const remove = useRemoveTeamMember(teamSlug);
  const handleRemove = useCallback(async () => {
    try {
      await remove.mutateAsync(member.user_id);
    } catch {
      toastManager.add({ title: t("removeFailed"), type: "error" });
    }
  }, [remove, member.user_id, t]);
  return (
    <div className="flex items-center justify-between rounded border p-3">
      <div>
        <p>{member.user.name}</p>
        <p className="text-muted-foreground text-sm">{member.role.name}</p>
      </div>
      {canManage && member.role.id !== "owner" ? (
        <Button
          disabled={remove.isPending}
          onClick={handleRemove}
          variant="outline"
          size="sm"
        >
          {t("remove")}
        </Button>
      ) : null}
    </div>
  );
};
