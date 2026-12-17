"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldControl,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toastManager } from "@/components/ui/toast";
import { useUpdateResource } from "@/features/resource/queries";
import type { Resource } from "@/features/resource/types";

interface ResourceLinksFormValues {
  source_url: string;
  issues_url: string;
  wiki_url: string;
  discord_url: string;
}

const normalizeOptionalString = (value: string) => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

interface ResourceLinksFormProps {
  resource: Resource;
}

export const ResourceLinksForm = ({ resource }: ResourceLinksFormProps) => {
  const router = useRouter();
  const t = useTranslations("resource.settings");
  const updateResource = useUpdateResource(
    resource.owner.handle,
    resource.slug
  );

  const defaultValues: ResourceLinksFormValues = {
    discord_url: resource.discord_url ?? "",
    issues_url: resource.issues_url ?? "",
    source_url: resource.source_url ?? "",
    wiki_url: resource.wiki_url ?? "",
  };

  const linksSchema = useMemo(
    () =>
      z.object({
        discord_url: z.string().url(t("errors.invalidUrl")).or(z.literal("")),
        issues_url: z.string().url(t("errors.invalidUrl")).or(z.literal("")),
        source_url: z.string().url(t("errors.invalidUrl")).or(z.literal("")),
        wiki_url: z.string().url(t("errors.invalidUrl")).or(z.literal("")),
      }),
    [t]
  );

  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      try {
        await updateResource.mutateAsync({
          discord_url: normalizeOptionalString(value.discord_url),
          expected_revision: resource.revision,
          issues_url: normalizeOptionalString(value.issues_url),
          source_url: normalizeOptionalString(value.source_url),
          wiki_url: normalizeOptionalString(value.wiki_url),
        });
        toastManager.add({
          description: t("toast.success.description"),
          title: t("toast.success.title"),
          type: "success",
        });
        router.refresh();
      } catch {
        toastManager.add({
          description: t("toast.error.description"),
          title: t("toast.error.title"),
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
        const result = linksSchema.safeParse(value);

        if (result.success) {
          return;
        }

        const flattened = z.treeifyError(result.error);
        const errors: Partial<Record<keyof ResourceLinksFormValues, string>> =
          {};
        for (const [key, property] of Object.entries(
          flattened.properties ?? {}
        )) {
          const firstMessage = property?.errors?.[0];
          if (typeof firstMessage === "string") {
            errors[key as keyof ResourceLinksFormValues] = firstMessage;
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
    <Form
      aria-label={t("ariaLabel")}
      id="resource-links-form"
      noValidate
      onSubmit={handleFormSubmit}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-medium text-base">
              {t("sections.links.title")}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">
              {t("sections.links.description")}
            </p>
          </div>

          <form.Field name="source_url">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.sourceUrl.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.sourceUrl.placeholder")}
                  render={<Input type="url" />}
                  value={field.state.value}
                />
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <form.Field name="issues_url">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.issuesUrl.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.issuesUrl.placeholder")}
                  render={<Input type="url" />}
                  value={field.state.value}
                />
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <form.Field name="wiki_url">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.wikiUrl.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.wikiUrl.placeholder")}
                  render={<Input type="url" />}
                  value={field.state.value}
                />
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <form.Field name="discord_url">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.discordUrl.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.discordUrl.placeholder")}
                  render={<Input type="url" />}
                  value={field.state.value}
                />
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>
        </div>

        <div className="flex items-center justify-end gap-3 border-t pt-6">
          <Button
            disabled={form.state.isSubmitting || updateResource.isPending}
            form="resource-links-form"
            type="submit"
          >
            {form.state.isSubmitting || updateResource.isPending
              ? t("actions.saving")
              : t("actions.save")}
          </Button>
        </div>
      </div>
    </Form>
  );
};
