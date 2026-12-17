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
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toastManager } from "@/components/ui/toast";
import { useUpdateResource } from "@/features/resource/queries";
import type { Resource, ResourceVisibility } from "@/features/resource/types";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

interface ResourceSettingsFormValues {
  name: string;
  slug: string;
  summary: string;
  visibility: ResourceVisibility;
  license: string;
}

interface ResourceSettingsFormProps {
  resource: Resource;
  onSubmit?: (values: ResourceSettingsFormValues) => Promise<void>;
}

/* ---------------------------------------------------------------------------
 * Constants
 * --------------------------------------------------------------------------*/

const VISIBILITY_VALUES: ResourceVisibility[] = [
  "public",
  "unlisted",
  "private",
];

const SLUG_REGEX = /^[a-z0-9-]+$/;

const normalizeOptionalString = (value: string) => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

/* ---------------------------------------------------------------------------
 * ResourceSettingsForm Component
 * --------------------------------------------------------------------------*/

export const ResourceSettingsForm = ({
  resource,
  onSubmit,
}: ResourceSettingsFormProps) => {
  const router = useRouter();
  const t = useTranslations("resource.settings");
  const updateResource = useUpdateResource(
    resource.owner.handle,
    resource.slug
  );

  const visibilityOptions = useMemo(
    () =>
      VISIBILITY_VALUES.map((value) => ({
        label: t(`fields.visibility.options.${value}`),
        value,
      })),
    [t]
  );

  const handleSubmit =
    onSubmit ??
    (async (values: ResourceSettingsFormValues) => {
      const updatedResource = await updateResource.mutateAsync({
        expected_revision: resource.revision,
        license: normalizeOptionalString(values.license),
        name: values.name.trim(),
        slug: values.slug.trim(),
        summary: values.summary.trim(),
        visibility: values.visibility,
      });

      if (updatedResource.slug !== resource.slug) {
        router.push(`/${resource.owner.handle}/${updatedResource.slug}/manage`);
        return;
      }

      router.refresh();
    });

  const settingsSchema = useMemo(
    () =>
      z.object({
        license: z.string().optional(),
        name: z.string().trim().min(1, t("errors.nameRequired")),
        slug: z
          .string()
          .trim()
          .min(1, t("errors.slugRequired"))
          .regex(SLUG_REGEX, t("errors.slugInvalid")),
        summary: z
          .string()
          .min(1, t("errors.summaryRequired"))
          .max(256, t("errors.summaryTooLong")),
        visibility: z.enum(["public", "unlisted", "private"]),
      }),
    [t]
  );

  const form = useForm({
    defaultValues: {
      license: resource.license ?? "",
      name: resource.name,
      slug: resource.slug,
      summary: resource.summary,
      visibility: resource.visibility,
    },
    onSubmit: async ({ value }) => {
      try {
        await handleSubmit(value);
        toastManager.add({
          description: t("toast.success.description"),
          title: t("toast.success.title"),
          type: "success",
        });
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
        const result = settingsSchema.safeParse(value);

        if (result.success) {
          return;
        }

        const flattened = z.treeifyError(result.error);
        const errors: Partial<
          Record<keyof ResourceSettingsFormValues, string>
        > = {};
        for (const [key, property] of Object.entries(
          flattened.properties ?? {}
        )) {
          const firstMessage = property?.errors?.[0];
          if (typeof firstMessage === "string") {
            errors[key as keyof ResourceSettingsFormValues] = firstMessage;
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

  const handleVisibilityChange = useCallback(
    (value: string | null) => {
      if (value) {
        form.setFieldValue("visibility", value as ResourceVisibility);
      }
    },
    [form]
  );

  return (
    <Form
      aria-label={t("ariaLabel")}
      id="resource-settings-form"
      noValidate
      onSubmit={handleFormSubmit}
    >
      <div className="flex flex-col gap-6">
        {/* 基本信息 */}
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-medium text-base">
              {t("sections.basic.title")}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">
              {t("sections.basic.description")}
            </p>
          </div>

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

          <form.Field name="slug">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.slug.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.slug.placeholder")}
                  render={<Input />}
                  required
                  value={field.state.value}
                />
                <FieldDescription>
                  {t("fields.slug.description", {
                    handle: resource.owner.handle,
                    slug: field.state.value || "my-resource",
                  })}
                </FieldDescription>
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <form.Field name="summary">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.summary.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.summary.placeholder")}
                  render={<Textarea />}
                  required
                  value={field.state.value}
                />
                <FieldDescription>
                  {t("fields.summary.description")}
                </FieldDescription>
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>
        </div>

        {/* 可见性设置 */}
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-medium text-base">
              {t("sections.visibility.title")}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">
              {t("sections.visibility.description")}
            </p>
          </div>

          <form.Field name="visibility">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.visibility.label")}</FieldLabel>
                <Select
                  onValueChange={handleVisibilityChange}
                  value={field.state.value}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {visibilityOptions.find(
                        (o) => o.value === field.state.value
                      )?.label ?? t("fields.visibility.placeholder")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectPopup>
                    {visibilityOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectPopup>
                </Select>
                <FieldDescription>
                  {field.state.value === "public" &&
                    t("fields.visibility.notes.public")}
                  {field.state.value === "unlisted" &&
                    t("fields.visibility.notes.unlisted")}
                  {field.state.value === "private" &&
                    t("fields.visibility.notes.private")}
                </FieldDescription>
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <form.Field name="license">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.license.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.license.placeholder")}
                  render={<Input />}
                  value={field.state.value}
                />
                <FieldDescription>
                  {t("fields.license.description")}
                </FieldDescription>
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>
        </div>

        {/* 提交按钮 */}
        <div className="flex items-center justify-end gap-3 border-t pt-6">
          <Button
            disabled={form.state.isSubmitting || updateResource.isPending}
            form="resource-settings-form"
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
