"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldControl,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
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
import { useCreateResourceVersion } from "@/features/resource/queries";
import type {
  CreateResourceVersionRequest,
  UploadedResourceFile,
  GameId,
  Resource,
  VersionType,
} from "@/features/resource/types";

import { useVersionFile } from "./use-version-file";

const LIST_SEPARATOR_REGEX = /[\n,]/g;

interface ResourceVersionFormValues {
  version_number: string;
  version_type: VersionType;
  name: string;
  changelog: string;
  featured: boolean;
  loaders: string;
  game_versions: string;
}

interface ResourceVersionFormProps {
  resource: Resource;
}

const normalizeOptionalString = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const parseList = (value: string): string[] =>
  value
    .split(LIST_SEPARATOR_REGEX)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

const useVersionTypeOptions = () => {
  const tVersions = useTranslations("resource.versions");
  return [
    { label: tVersions("releaseType.release"), value: "release" },
    { label: tVersions("releaseType.beta"), value: "beta" },
    { label: tVersions("releaseType.alpha"), value: "alpha" },
  ] as const;
};

interface VersionFormActions {
  handleSubmit: () => Promise<void>;
  setFieldValue: {
    (name: "version_type", value: VersionType): void;
    (name: "featured", value: boolean): void;
  };
}
const useVersionFormActions = (form: VersionFormActions) => {
  const handleFormSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      await form.handleSubmit();
    },
    [form]
  );

  const handleVersionTypeChange = useCallback(
    (value: string | null) => {
      if (value) {
        form.setFieldValue("version_type", value as VersionType);
      }
    },
    [form]
  );

  const handleFeaturedChange = useCallback(
    (value: boolean | "indeterminate") => {
      form.setFieldValue("featured", value === true);
    },
    [form]
  );

  return { handleFeaturedChange, handleFormSubmit, handleVersionTypeChange };
};
const versionPayload = (
  value: ResourceVersionFormValues,
  file: UploadedResourceFile,
  gameId?: GameId
): CreateResourceVersionRequest => ({
  changelog: normalizeOptionalString(value.changelog),
  featured: value.featured,
  files: [{ file_id: file.file_id, is_primary: true }],
  game_versions: parseList(value.game_versions),
  loaders: gameId === "hytale" ? [] : parseList(value.loaders),
  name: normalizeOptionalString(value.name),
  version_number: value.version_number.trim(),
  version_type: value.version_type,
});
export const ResourceVersionForm = ({ resource }: ResourceVersionFormProps) => {
  const router = useRouter();
  const fileUpload = useVersionFile(resource);
  const t = useTranslations("resource.versions.manage");
  const createVersion = useCreateResourceVersion(
    resource.owner.handle,
    resource.slug
  );

  const versionSchema = useMemo(
    () =>
      z.object({
        changelog: z
          .string()
          .max(2000, t("errors.changelogTooLong"))
          .or(z.literal("")),
        featured: z.boolean(),
        game_versions: z.string().optional(),
        loaders: z.string().optional(),
        name: z.string().max(120, t("errors.nameTooLong")).or(z.literal("")),
        version_number: z
          .string()
          .trim()
          .min(1, t("errors.versionNumberRequired")),
        version_type: z.union([
          z.literal("release"),
          z.literal("beta"),
          z.literal("alpha"),
        ]),
      }),
    [t]
  );

  const versionTypeOptions = useVersionTypeOptions();

  const form = useForm({
    defaultValues: {
      changelog: "",
      featured: false,
      game_versions: "",
      loaders: "",
      name: "",
      version_number: "",
      version_type: "release" as VersionType,
    },
    onSubmit: async ({ value }) => {
      try {
        const file = await fileUpload.requireFile();
        if (!file) {
          return;
        }
        await createVersion.mutateAsync(
          versionPayload(value, file, resource.game_id)
        );

        toastManager.add({
          description: t("toast.success.description"),
          title: t("toast.success.title"),
          type: "success",
        });
        form.reset();
        fileUpload.reset();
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
        const result = versionSchema.safeParse(value);

        if (result.success) {
          return;
        }

        const flattened = z.treeifyError(result.error);
        const errors: Partial<Record<keyof ResourceVersionFormValues, string>> =
          {};
        for (const [key, property] of Object.entries(
          flattened.properties ?? {}
        )) {
          const firstMessage = property?.errors?.[0];
          if (typeof firstMessage === "string") {
            errors[key as keyof ResourceVersionFormValues] = firstMessage;
          }
        }

        return { fields: errors, form: errors };
      },
    },
  });

  const { handleFormSubmit, handleVersionTypeChange, handleFeaturedChange } =
    useVersionFormActions(form);

  return (
    <form
      className="flex w-full flex-col gap-4"
      aria-label={t("ariaLabel")}
      id="resource-version-form"
      noValidate
      onSubmit={handleFormSubmit}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-medium text-base">
              {t("sections.details.title")}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">
              {t("sections.details.description")}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <form.Field name="version_number">
              {(field) => (
                <Field
                  dirty={field.state.meta.isDirty}
                  invalid={!field.state.meta.isValid}
                  name={field.name}
                  touched={field.state.meta.isTouched}
                >
                  <FieldLabel>{t("fields.versionNumber.label")}</FieldLabel>
                  <FieldControl
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    placeholder={t("fields.versionNumber.placeholder")}
                    render={<Input />}
                    value={field.state.value}
                  />
                  <FieldError match={!field.state.meta.isValid}>
                    {field.state.meta.errors.join(", ")}
                  </FieldError>
                </Field>
              )}
            </form.Field>

            <form.Field name="version_type">
              {(field) => (
                <Field
                  dirty={field.state.meta.isDirty}
                  invalid={!field.state.meta.isValid}
                  name={field.name}
                  touched={field.state.meta.isTouched}
                >
                  <FieldLabel>{t("fields.versionType.label")}</FieldLabel>
                  <Select
                    onValueChange={handleVersionTypeChange}
                    value={field.state.value}
                  >
                    <SelectTrigger>
                      <SelectValue>
                        {versionTypeOptions.find(
                          (option) => option.value === field.state.value
                        )?.label ?? t("fields.versionType.placeholder")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectPopup>
                      {versionTypeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectPopup>
                  </Select>
                  <FieldError match={!field.state.meta.isValid}>
                    {field.state.meta.errors.join(", ")}
                  </FieldError>
                </Field>
              )}
            </form.Field>
          </div>

          <form.Field name="name">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.versionName.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.versionName.placeholder")}
                  render={<Input />}
                  value={field.state.value}
                />
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <form.Field name="changelog">
            {(field) => (
              <Field
                dirty={field.state.meta.isDirty}
                invalid={!field.state.meta.isValid}
                name={field.name}
                touched={field.state.meta.isTouched}
              >
                <FieldLabel>{t("fields.changelog.label")}</FieldLabel>
                <FieldControl
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder={t("fields.changelog.placeholder")}
                  render={<Textarea />}
                  value={field.state.value}
                />
                <FieldError match={!field.state.meta.isValid}>
                  {field.state.meta.errors.join(", ")}
                </FieldError>
              </Field>
            )}
          </form.Field>

          <div className="grid gap-4 md:grid-cols-2">
            <form.Field name="featured">
              {(field) => (
                <Field name={field.name}>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={field.state.value}
                      id="version-featured"
                      onCheckedChange={handleFeaturedChange}
                    />
                    <FieldLabel htmlFor="version-featured">
                      {t("fields.featured.label")}
                    </FieldLabel>
                  </div>
                </Field>
              )}
            </form.Field>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-medium text-base">
              {t("sections.compatibility.title")}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">
              {t("sections.compatibility.description")}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {resource.game_id === "hytale" ? null : (
              <form.Field name="loaders">
                {(field) => (
                  <Field
                    dirty={field.state.meta.isDirty}
                    invalid={!field.state.meta.isValid}
                    name={field.name}
                    touched={field.state.meta.isTouched}
                  >
                    <FieldLabel>{t("fields.loaders.label")}</FieldLabel>
                    <FieldControl
                      onBlur={field.handleBlur}
                      onValueChange={field.handleChange}
                      placeholder={t("fields.loaders.placeholder")}
                      render={<Input />}
                      value={field.state.value}
                    />
                  </Field>
                )}
              </form.Field>
            )}

            <form.Field name="game_versions">
              {(field) => (
                <Field
                  dirty={field.state.meta.isDirty}
                  invalid={!field.state.meta.isValid}
                  name={field.name}
                  touched={field.state.meta.isTouched}
                >
                  <FieldLabel>{t("fields.gameVersions.label")}</FieldLabel>
                  <FieldControl
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    placeholder={t("fields.gameVersions.placeholder")}
                    render={<Input />}
                    value={field.state.value}
                  />
                </Field>
              )}
            </form.Field>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div>
            <h3 className="font-medium text-base">
              {t("sections.files.title")}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm">
              {t("sections.files.description")}
            </p>
          </div>

          <label
            className="flex flex-col gap-2"
            htmlFor="resource-version-file"
          >
            {t("upload.label")}
            <Input
              accept=".jar,.zip,.mcpack,.mcworld"
              id="resource-version-file"
              type="file"
              disabled={form.state.isSubmitting}
              onChange={fileUpload.handleChange}
            />
          </label>
          <p className="text-muted-foreground text-sm">
            {t("upload.description", { limit: fileUpload.limit })}
          </p>
          {fileUpload.selectedFile ? (
            <p>
              {fileUpload.selectedFile.name} ({fileUpload.selectedFile.size}{" "}
              bytes)
            </p>
          ) : null}
          {fileUpload.error ? <p role="alert">{fileUpload.error}</p> : null}
        </div>

        <div className="flex items-center justify-end gap-3 border-t pt-6">
          <Button
            disabled={form.state.isSubmitting || createVersion.isPending}
            form="resource-version-form"
            type="submit"
          >
            {form.state.isSubmitting || createVersion.isPending
              ? t("actions.creating")
              : t("actions.create")}
          </Button>
        </div>
      </div>
    </form>
  );
};
