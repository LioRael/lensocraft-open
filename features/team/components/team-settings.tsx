"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toastManager } from "@/components/ui/toast";
import { useDeleteTeam, useUpdateTeam } from "@/features/team/queries";
import type { TeamDetail } from "@/features/team/types";
import { cn } from "@/lib/utils";

interface TeamSettingsProps {
  team: TeamDetail;
  className?: string;
}

interface TeamSettingsFormValues {
  name: string;
  description: string;
}

const useTeamDelete = (
  teamSlug: string,
  t: ReturnType<typeof useTranslations<"team.settings">>
) => {
  const router = useRouter();
  const deleteTeam = useDeleteTeam();
  const [confirmation, setConfirmation] = useState("");

  const handleDelete = useCallback(async () => {
    try {
      await deleteTeam.mutateAsync(teamSlug);
      toastManager.add({
        description: t("toast.deleteSuccess.description"),
        title: t("toast.deleteSuccess.title"),
        type: "success",
      });
      router.push("/");
    } catch {
      toastManager.add({
        description: t("toast.deleteError.description"),
        title: t("toast.deleteError.title"),
        type: "error",
      });
    }
  }, [deleteTeam, teamSlug, t, router]);

  const handleConfirmationChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setConfirmation(e.target.value);
    },
    []
  );

  return {
    canDelete: confirmation === teamSlug,
    confirmation,
    handleConfirmationChange,
    handleDelete,
    isPending: deleteTeam.isPending,
  };
};

export const TeamSettings = ({ team, className }: TeamSettingsProps) => {
  const router = useRouter();
  const t = useTranslations("team.settings");
  const updateTeam = useUpdateTeam();
  const teamDelete = useTeamDelete(team.slug, t);

  const settingsSchema = useMemo(
    () =>
      z.object({
        description: z.string().max(500, t("errors.descriptionTooLong")),
        name: z.string().trim().min(1, t("errors.nameRequired")),
      }),
    [t]
  );

  const form = useForm({
    defaultValues: { description: team.description ?? "", name: team.name },
    onSubmit: async ({ value }) => {
      try {
        await updateTeam.mutateAsync({
          payload: {
            description: value.description.trim() || undefined,
            name: value.name.trim(),
          },
          slug: team.slug,
        });
        toastManager.add({
          description: t("toast.updateSuccess.description"),
          title: t("toast.updateSuccess.title"),
          type: "success",
        });
        router.refresh();
      } catch {
        toastManager.add({
          description: t("toast.updateError.description"),
          title: t("toast.updateError.title"),
          type: "error",
        });
      }
    },
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: {
      onDynamic: ({ value }) => {
        const result = settingsSchema.safeParse(value);

        if (result.success) {
          return;
        }

        const flattened = z.treeifyError(result.error);
        const errors: Partial<Record<keyof TeamSettingsFormValues, string>> =
          {};
        for (const [key, property] of Object.entries(
          flattened.properties ?? {}
        )) {
          const firstMessage = property?.errors?.[0];
          if (typeof firstMessage === "string") {
            errors[key as keyof TeamSettingsFormValues] = firstMessage;
          }
        }

        return { fields: errors, form: errors };
      },
    },
  });

  const handleFormSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      await form.handleSubmit();
    },
    [form]
  );

  return (
    <div className={cn("space-y-8", className)}>
      {/* General Settings */}
      <div className="space-y-6">
        <div>
          <h2 className="font-semibold text-lg">
            {t("sections.general.title")}
          </h2>
          <p className="text-muted-foreground text-sm">
            {t("sections.general.description")}
          </p>
        </div>

        <Form
          aria-label={t("ariaLabel")}
          id="team-settings-form"
          noValidate
          onSubmit={handleFormSubmit}
        >
          <div className="flex flex-col gap-5">
            <form.Field name="name">
              {(field) => (
                <Field
                  dirty={field.state.meta.isDirty}
                  invalid={!field.state.meta.isValid}
                  name={field.name}
                  touched={field.state.meta.isTouched}
                >
                  <FieldLabel>{t("fields.name.label")}</FieldLabel>
                  <FieldControl
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    placeholder={t("fields.name.placeholder")}
                    render={<Input />}
                    required
                    value={field.state.value}
                  />
                  <FieldError match={!field.state.meta.isValid}>
                    {field.state.meta.errors.join(", ")}
                  </FieldError>
                </Field>
              )}
            </form.Field>

            <form.Field name="description">
              {(field) => (
                <Field
                  dirty={field.state.meta.isDirty}
                  invalid={!field.state.meta.isValid}
                  name={field.name}
                  touched={field.state.meta.isTouched}
                >
                  <FieldLabel>{t("fields.description.label")}</FieldLabel>
                  <FieldControl
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    placeholder={t("fields.description.placeholder")}
                    render={<Textarea rows={4} />}
                    value={field.state.value}
                  />
                  <FieldDescription>
                    {t("fields.description.description")}
                  </FieldDescription>
                  <FieldError match={!field.state.meta.isValid}>
                    {field.state.meta.errors.join(", ")}
                  </FieldError>
                </Field>
              )}
            </form.Field>

            <div className="flex justify-end pt-2">
              <Button
                disabled={form.state.isSubmitting || updateTeam.isPending}
                form="team-settings-form"
                type="submit"
              >
                {form.state.isSubmitting || updateTeam.isPending
                  ? t("actions.saving")
                  : t("actions.save")}
              </Button>
            </div>
          </div>
        </Form>
      </div>

      {/* Danger Zone */}
      {team.permissions?.can_delete ? (
        <div className="space-y-4 rounded-lg border border-destructive/50 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 text-destructive" />
            <div>
              <h2 className="font-semibold text-destructive text-lg">
                {t("sections.danger.title")}
              </h2>
              <p className="text-muted-foreground text-sm">
                {t("sections.danger.description")}
              </p>
            </div>
          </div>

          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button variant="destructive">
                  <Trash2 className="mr-2 size-4" />
                  {t("actions.delete")}
                </Button>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("deleteDialog.title")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("deleteDialog.description", { name: team.name })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="py-4">
                <p className="mb-2 text-sm">
                  {t("deleteDialog.confirmPrompt", { slug: team.slug })}
                </p>
                <Input
                  onChange={teamDelete.handleConfirmationChange}
                  placeholder={team.slug}
                  value={teamDelete.confirmation}
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogClose render={<Button variant="outline" />}>
                  {t("deleteDialog.cancel")}
                </AlertDialogClose>
                <Button
                  disabled={!teamDelete.canDelete || teamDelete.isPending}
                  onClick={teamDelete.handleDelete}
                  variant="destructive"
                >
                  {teamDelete.isPending
                    ? t("deleteDialog.deleting")
                    : t("deleteDialog.confirm")}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : null}
    </div>
  );
};
