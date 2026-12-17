"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { toastManager } from "@/components/ui/toast";
import { useHandleAvailability } from "@/features/handle/queries";
import { useCreateTeam } from "@/features/team/queries";
import { useDebounce } from "@/hooks/use-debounce";

interface TeamFormValues {
  name: string;
  slug: string;
  description: string;
}

const defaultValues: TeamFormValues = {
  description: "",
  name: "",
  slug: "",
};

const SLUG_REGEX = /^[a-z0-9-]+$/;

const SlugStatus = ({
  isValidSlug,
  isCheckingAvailability,
  isAvailabilityError,
  isAvailable,
  t,
}: {
  isValidSlug: boolean;
  isCheckingAvailability: boolean;
  isAvailabilityError: boolean;
  isAvailable: boolean | undefined;
  t: ReturnType<typeof useTranslations<"new.team">>;
}) => {
  if (!isValidSlug) {
    return null;
  }
  if (isCheckingAvailability) {
    return (
      <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <Loader2 className="size-3.5 animate-spin" />
        {t("form.slug.checking")}
      </span>
    );
  }
  if (isAvailabilityError) {
    return (
      <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
        {t("form.slug.checkError")}
      </span>
    );
  }
  if (isAvailable) {
    return (
      <span className="flex items-center gap-1.5 text-emerald-600 text-xs dark:text-emerald-400">
        <CheckCircle2 className="size-3.5" />
        {t("form.slug.available")}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-destructive-foreground text-xs">
      <XCircle className="size-3.5" />
      {t("form.slug.unavailable")}
    </span>
  );
};

interface TeamFormProps {
  onSuccess?: (teamSlug: string) => void;
  onCancel?: () => void;
  showCancelButton?: boolean;
  renderFooter?: (props: {
    isSubmitting: boolean;
    isDisabled: boolean;
    cancelButton: React.ReactNode;
    submitButton: React.ReactNode;
  }) => React.ReactNode;
}

const useSlugAvailability = () => {
  const [slugInput, setSlugInput] = useState("");
  const debouncedSlug = useDebounce(slugInput, 300);
  const isValidSlug =
    debouncedSlug.length > 0 && SLUG_REGEX.test(debouncedSlug);
  const {
    data: availability,
    isFetching: isCheckingAvailability,
    isError: isAvailabilityError,
  } = useHandleAvailability(debouncedSlug, isValidSlug);
  const isSlugUnavailable = isValidSlug && availability?.available === false;
  return {
    availability,
    isAvailabilityError,
    isCheckingAvailability,
    isSlugUnavailable,
    isValidSlug,
    setSlugInput,
  };
};

export const TeamForm = ({
  onSuccess,
  onCancel,
  showCancelButton = true,
  renderFooter,
}: TeamFormProps) => {
  const router = useRouter();
  const t = useTranslations("new.team");
  const createTeam = useCreateTeam();
  const slug = useSlugAvailability();

  const teamSchema = useMemo(
    () =>
      z.object({
        description: z.string().max(256, t("errors.descriptionTooLong")),
        name: z.string().trim().min(1, t("errors.nameRequired")),
        slug: z
          .string()
          .trim()
          .min(1, t("errors.slugRequired"))
          .regex(SLUG_REGEX, t("errors.slugInvalid")),
      }),
    [t]
  );

  const form = useForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      if (slug.availability && !slug.availability.available) {
        toastManager.add({
          description: t("errors.slugUnavailable"),
          title: t("errors.slugUnavailableTitle"),
          type: "error",
        });
        return;
      }

      try {
        await createTeam.mutateAsync({
          description: value.description || undefined,
          name: value.name,
          slug: value.slug,
        });
        toastManager.add({
          description: t("success.description"),
          title: t("success.title"),
          type: "success",
        });
        onSuccess?.(value.slug);
        if (!onSuccess) {
          router.push(`/${value.slug}`);
        }
      } catch {
        toastManager.add({
          description: t("errors.createFailedDescription"),
          title: t("errors.createFailedTitle"),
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
        const result = teamSchema.safeParse(value);

        if (result.success) {
          return;
        }

        const flattened = z.treeifyError(result.error);
        const errors: Partial<Record<keyof TeamFormValues, string>> = {};
        for (const [key, property] of Object.entries(
          flattened.properties ?? {}
        )) {
          const firstMessage = property?.errors?.[0];
          if (typeof firstMessage === "string") {
            errors[key as keyof TeamFormValues] = firstMessage;
          }
        }

        return { fields: errors, form: errors };
      },
    },
  });

  const handleNameChange = useCallback(
    (name: string) => {
      form.setFieldValue("name", name);
      const derived = name
        .toLowerCase()
        .replaceAll(/\s+/g, "-")
        .replaceAll(/[^a-z0-9-]/g, "");
      form.setFieldValue("slug", derived);
      slug.setSlugInput(derived);
    },
    [form, slug]
  );

  const handleSlugChange = useCallback(
    (value: string) => {
      form.setFieldValue("slug", value);
      slug.setSlugInput(value);
    },
    [form, slug]
  );

  const handleFormSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      await form.handleSubmit();
    },
    [form]
  );

  return (
    <Form
      aria-label={t("form.ariaLabel")}
      id="team-form"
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
              <FieldLabel>{t("form.name.label")}</FieldLabel>
              <FieldControl
                onBlur={field.handleBlur}
                onValueChange={handleNameChange}
                placeholder={t("form.name.placeholder")}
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
              invalid={!field.state.meta.isValid || slug.isSlugUnavailable}
              name={field.name}
              touched={field.state.meta.isTouched}
            >
              <FieldLabel>{t("form.slug.label")}</FieldLabel>
              <FieldControl
                onBlur={field.handleBlur}
                onValueChange={handleSlugChange}
                placeholder={t("form.slug.placeholder")}
                render={<Input />}
                required
                value={field.state.value}
              />
              <div className="flex items-center justify-between gap-2">
                <FieldDescription>
                  {t("form.slug.description", {
                    slug: field.state.value || "my-team",
                  })}
                </FieldDescription>
                <SlugStatus
                  isAvailable={slug.availability?.available}
                  isAvailabilityError={slug.isAvailabilityError}
                  isCheckingAvailability={slug.isCheckingAvailability}
                  isValidSlug={slug.isValidSlug}
                  t={t}
                />
              </div>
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
              <FieldLabel>{t("form.description.label")}</FieldLabel>
              <FieldControl
                onBlur={field.handleBlur}
                onValueChange={field.handleChange}
                placeholder={t("form.description.placeholder")}
                render={<Textarea />}
                value={field.state.value}
              />
              <FieldDescription>{t("form.description.hint")}</FieldDescription>
              <FieldError match={!field.state.meta.isValid}>
                {field.state.meta.errors.join(", ")}
              </FieldError>
            </Field>
          )}
        </form.Field>
      </div>

      {(() => {
        const isDisabled =
          form.state.isSubmitting ||
          slug.isCheckingAvailability ||
          slug.isSlugUnavailable;

        const cancelButton = showCancelButton ? (
          <Button
            onClick={onCancel}
            render={onCancel ? undefined : <Link href="/" />}
            type="button"
            variant="ghost"
          >
            {t("form.cancel")}
          </Button>
        ) : null;

        const submitButton = (
          <Button disabled={isDisabled} form="team-form" type="submit">
            {t("form.submit")}
          </Button>
        );

        if (renderFooter) {
          return renderFooter({
            cancelButton,
            isDisabled,
            isSubmitting: form.state.isSubmitting,
            submitButton,
          });
        }

        return (
          <div className="flex items-center justify-end gap-3">
            {cancelButton}
            {submitButton}
          </div>
        );
      })()}
    </Form>
  );
};
