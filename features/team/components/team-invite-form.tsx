"use client";

import { useForm } from "@tanstack/react-form";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { toastManager } from "@/components/ui/toast";
import { TeamInviteInput } from "@/features/team/components/team-invite-input";
import { TeamInvitedList } from "@/features/team/components/team-invited-list";
import { useInviteTeamMember, useTeamRoles } from "@/features/team/queries";
import type { InvitedMember, TeamRole } from "@/features/team/types";

type InvitedMemberWithId = InvitedMember & { id: string };

interface TeamInviteFormProps {
  teamSlug: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  onSkip?: () => void;
  showCancelButton?: boolean;
  renderFooter?: (props: {
    isSubmitting: boolean;
    isDisabled: boolean;
    cancelButton: React.ReactNode;
    skipButton: React.ReactNode;
    submitButton: React.ReactNode;
  }) => React.ReactNode;
}

const toValidInvites = (
  invites: InvitedMemberWithId[],
  fallbackRoleId: string
): InvitedMemberWithId[] =>
  invites
    .map((invite) => ({
      ...invite,
      roleId: invite.roleId || fallbackRoleId,
    }))
    .filter(
      (invite) => Boolean(invite.email?.trim()) && Boolean(invite.roleId)
    );

const showInviteErrorToast = (t: ReturnType<typeof useTranslations>) => {
  toastManager.add({
    description: t("errors.inviteFailedDescription"),
    title: t("errors.inviteFailedTitle"),
    type: "error",
  });
};

const showInviteSuccessToast = (t: ReturnType<typeof useTranslations>) => {
  toastManager.add({
    description: t("success.description"),
    title: t("success.title"),
    type: "success",
  });
};

const showInviteValidationErrorToast = (
  t: ReturnType<typeof useTranslations>
) => {
  toastManager.add({
    description: t("errors.emailInvalid"),
    title: t("errors.inviteFailedTitle"),
    type: "error",
  });
};

const sendTeamInvites = async ({
  invites,
  mutateAsync,
  teamSlug,
}: {
  invites: InvitedMemberWithId[];
  mutateAsync: ReturnType<typeof useInviteTeamMember>["mutateAsync"];
  teamSlug: string;
}) => {
  for (const invite of invites) {
    await mutateAsync({
      email: invite.email,
      message: invite.message || undefined,
      roleId: invite.roleId,
      teamSlug,
    });
  }
};

interface PendingInvitesFieldProps {
  members: InvitedMemberWithId[];
  onMembersChange: (members: InvitedMemberWithId[]) => void;
  roles: TeamRole[];
  isLoadingRoles: boolean;
  placeholder: string;
}

const PendingInvitesField = ({
  members,
  onMembersChange,
  roles,
  isLoadingRoles,
  placeholder,
}: PendingInvitesFieldProps) => {
  const handleAddInvites = useCallback(
    (invites: { email: string; roleId: string }[]) => {
      const newInvites: InvitedMemberWithId[] = invites.map((invite) => ({
        id: crypto.randomUUID(),
        ...invite,
        message: "",
      }));
      onMembersChange([...members, ...newInvites]);
    },
    [members, onMembersChange]
  );

  const handleRoleChange = useCallback(
    (email: string, roleId: string) => {
      onMembersChange(
        members.map((invite) =>
          invite.email === email ? { ...invite, roleId } : invite
        )
      );
    },
    [members, onMembersChange]
  );

  return (
    <div className="flex flex-col gap-6">
      <TeamInviteInput
        inviteButtonText="添加"
        isLoadingRoles={isLoadingRoles}
        onInvite={handleAddInvites}
        placeholder={placeholder}
        roles={roles}
      />

      <TeamInvitedList
        isLoadingRoles={isLoadingRoles}
        members={members}
        onRoleChange={handleRoleChange}
        roles={roles}
      />
    </div>
  );
};

export const TeamInviteForm = ({
  teamSlug,
  onSuccess,
  onCancel,
  onSkip,
  showCancelButton = true,
  renderFooter,
}: TeamInviteFormProps) => {
  const t = useTranslations("new.team.invite");
  const inviteTeamMember = useInviteTeamMember();
  const { roles, isLoading: isLoadingRoles } = useTeamRoles(teamSlug);

  const defaultRole =
    roles.find((role) => role.name.toLowerCase() === "member") ??
    roles.find((role) => role.id === "viewer");

  const handleSubmitInvites = useCallback(
    async (pendingInvites: InvitedMemberWithId[]) => {
      if (pendingInvites.length === 0) {
        showInviteValidationErrorToast(t);
        return;
      }

      try {
        const validInvites = toValidInvites(
          pendingInvites,
          defaultRole?.id || ""
        );
        await sendTeamInvites({
          invites: validInvites,
          mutateAsync: inviteTeamMember.mutateAsync,
          teamSlug,
        });

        showInviteSuccessToast(t);

        onSuccess?.();
      } catch (error) {
        console.error("Invite error:", error);
        showInviteErrorToast(t);
      }
    },
    [defaultRole?.id, inviteTeamMember, onSuccess, t, teamSlug]
  );

  const form = useForm({
    defaultValues: {
      pendingInvites: [] as InvitedMemberWithId[],
    },
    onSubmit: async ({ value }) => {
      await handleSubmitInvites(value.pendingInvites);
    },
  });

  const handleFormSubmit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      await form.handleSubmit();
    },
    [form]
  );

  const handleSubmitClick = useCallback(async () => {
    await form.handleSubmit();
  }, [form]);

  return (
    <Form
      aria-label={t("form.ariaLabel")}
      id="team-invite-form"
      noValidate
      onSubmit={handleFormSubmit}
    >
      <form.Field name="pendingInvites">
        {(field) => (
          <PendingInvitesField
            isLoadingRoles={isLoadingRoles}
            members={field.state.value}
            onMembersChange={field.handleChange}
            placeholder={t("form.email.placeholder")}
            roles={roles}
          />
        )}
      </form.Field>

      {(() => {
        const isDisabled = form.state.isSubmitting || isLoadingRoles;

        const cancelButton = showCancelButton ? (
          <Button onClick={onCancel} type="button" variant="ghost">
            {t("form.cancel")}
          </Button>
        ) : null;

        const skipButton = (
          <Button onClick={onSkip} type="button" variant="ghost">
            {t("form.skip")}
          </Button>
        );

        const submitButton = (
          <Button
            disabled={isDisabled}
            onClick={handleSubmitClick}
            type="button"
          >
            {form.state.isSubmitting ? "发送中..." : t("form.submit")}
          </Button>
        );

        if (renderFooter) {
          return renderFooter({
            cancelButton,
            isDisabled,
            isSubmitting: form.state.isSubmitting,
            skipButton,
            submitButton,
          });
        }

        return (
          <div className="flex items-center justify-end gap-3">
            {cancelButton}
            {skipButton}
            {submitButton}
          </div>
        );
      })()}
    </Form>
  );
};
