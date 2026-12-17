"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TeamRole } from "@/features/team/types";

interface InvitedMember {
  email: string;
  roleId: string;
}

interface TeamInvitedListProps {
  members: InvitedMember[];
  roles: TeamRole[];
  onRoleChange?: (email: string, roleId: string) => void;
  isLoadingRoles?: boolean;
}

const InvitedMemberRow = ({
  member,
  roles,
  onRoleChange,
  isLoadingRoles,
  rolePlaceholder,
}: {
  member: InvitedMember;
  roles: TeamRole[];
  onRoleChange?: (email: string, roleId: string) => void;
  isLoadingRoles: boolean;
  rolePlaceholder: string;
}) => {
  const role = roles.find((r) => r.id === member.roleId);
  const handleValueChange = useCallback(
    (roleId: string | null) => {
      if (roleId) {
        onRoleChange?.(member.email, roleId);
      }
    },
    [onRoleChange, member.email]
  );

  return (
    <div
      className="flex items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3"
      key={member.email}
    >
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-muted">
          <span className="font-medium text-sm">
            {member.email.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="font-medium text-sm">{member.email}</span>
        </div>
      </div>
      <Select
        defaultValue={member.roleId}
        disabled={isLoadingRoles || !onRoleChange}
        onValueChange={handleValueChange}
        value={member.roleId}
      >
        <SelectTrigger className="w-[140px]">
          <SelectValue>{role?.name || rolePlaceholder}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {roles.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {r.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export const TeamInvitedList = ({
  members,
  roles,
  onRoleChange,
  isLoadingRoles = false,
}: TeamInvitedListProps) => {
  const t = useTranslations("new.team.invite");

  if (members.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-sm">
          {members.length} {t("form.member")}
        </h3>
      </div>

      <div className="flex flex-col gap-2">
        {members.map((member) => (
          <InvitedMemberRow
            isLoadingRoles={isLoadingRoles}
            key={member.email}
            member={member}
            onRoleChange={onRoleChange}
            rolePlaceholder={t("form.role.placeholder")}
            roles={roles}
          />
        ))}
      </div>
    </div>
  );
};
