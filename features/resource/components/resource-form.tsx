"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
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
import { useSession } from "@/features/auth/queries";
import {
  useCreateResource,
  useSlugAvailability,
} from "@/features/resource/queries";
import type {
  GameId,
  ResourceOwnerType,
  ResourceType,
} from "@/features/resource/types";
import { useMyTeams } from "@/features/team/queries";
import { useDebounce } from "@/hooks/use-debounce";

import { ResourceGamePicker } from "./resource-game-picker";

interface ResourceFormValues {
  name: string;
  slug: string;
  summary: string;
  ownerKey: string;
}

const defaultValues: ResourceFormValues = {
  name: "",
  ownerKey: "",
  slug: "",
  summary: "",
};

const SLUG_REGEX = /^[a-z0-9-]+$/;

interface OwnerOption {
  key: string;
  id: string;
  type: ResourceOwnerType;
  name: string;
  handle: string;
}

const buildOwnerOptions = (
  session:
    | { id: string; username: string; display_name: string | null }
    | null
    | undefined,
  teams: Array<{ id: string; slug: string; name: string }> | undefined
): OwnerOption[] => {
  if (!session) {
    return [];
  }

  const personal: OwnerOption = {
    handle: session.username,
    id: session.id,
    key: `user:${session.id}`,
    name: session.display_name || session.username,
    type: "user",
  };

  const teamOptions =
    teams?.map<OwnerOption>((team) => ({
      handle: team.slug,
      id: team.id,
      key: `team:${team.id}`,
      name: team.name,
      type: "team",
    })) ?? [];

  return [personal, ...teamOptions];
};

const extractValidationErrors = (
  result: { success: true } | { success: false; error: z.ZodError }
) => {
  if (result.success) {
    return;
  }

  const flattened = z.treeifyError(result.error) as {
    properties?: Record<string, { errors?: string[] }>;
  };
  const errors: Partial<Record<keyof ResourceFormValues, string>> = {};
  for (const [key, property] of Object.entries(flattened.properties ?? {})) {
    const firstMessage = property?.errors?.[0];
    if (typeof firstMessage === "string") {
      errors[key as keyof ResourceFormValues] = firstMessage;
    }
  }

  return { fields: errors, form: errors };
};

const buildResourceSchema = (t: (key: string) => string) =>
  z.object({
    name: z.string().trim().min(1, t("errors.nameRequired")),
    ownerKey: z.string().trim().min(1, t("errors.ownerRequired")),
    slug: z
      .string()
      .trim()
      .min(1, t("errors.slugRequired"))
      .regex(SLUG_REGEX, t("errors.slugInvalid")),
    summary: z
      .string()
      .min(1, t("errors.summaryRequired"))
      .max(256, t("errors.summaryTooLong")),
  });

const showSubmitError = (t: (key: string) => string, isSlugIssue: boolean) => {
  toastManager.add({
    description: t(
      isSlugIssue ? "errors.slugUnavailable" : "errors.createFailedDescription"
    ),
    title: t(
      isSlugIssue ? "errors.slugUnavailableTitle" : "errors.createFailedTitle"
    ),
    type: "error",
  });
};

const useOwnerState = (sessionId?: string) => {
  const { data: session } = useSession();
  const {
    items: teams,
    isLoading: isLoadingTeams,
    isFetching: isFetchingTeams,
    isError: isTeamsError,
  } = useMyTeams(1, 20, Boolean(sessionId));
  const ownerOptions = useMemo<OwnerOption[]>(
    () => buildOwnerOptions(session, teams),
    [session, teams]
  );
  const [selectedOwnerKey, setSelectedOwnerKey] = useState(
    ownerOptions[0]?.key ?? ""
  );
  const selectedOwner =
    ownerOptions.find((o) => o.key === selectedOwnerKey) ?? ownerOptions[0];

  return {
    isFetchingTeams,
    isLoadingTeams,
    isTeamsError,
    ownerOptions,
    selectedOwner,
    setSelectedOwnerKey,
  };
};

const useSlugState = (ownerId: string) => {
  const [slugInput, setSlugInput] = useState("");
  const debouncedSlug = useDebounce(slugInput, 300);
  const isValidSlug =
    debouncedSlug.length > 0 && SLUG_REGEX.test(debouncedSlug);
  const {
    data: availability,
    isFetching: isCheckingAvailability,
    isError: isAvailabilityError,
  } = useSlugAvailability(ownerId, debouncedSlug, isValidSlug);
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

const useResourceNavigation = () => {
  const router = useRouter();
  const [gameId, setGameId] = useState<GameId>("minecraft");
  return { gameId, handleGameChange: setGameId, router };
};

const useResourceFormLogic = (type: ResourceType, onSuccess?: () => void) => {
  const { router, gameId, handleGameChange } = useResourceNavigation();
  const t = useTranslations("new.resource");
  const { data: session } = useSession();
  const createResource = useCreateResource();
  const owner = useOwnerState(session?.id);
  const slug = useSlugState(owner.selectedOwner?.id ?? "");
  const resourceSchema = useMemo(() => buildResourceSchema(t), [t]);

  const form = useForm({
    defaultValues: {
      ...defaultValues,
      ownerKey: owner.selectedOwner?.key ?? "",
    },
    onSubmit: async ({ value }) => {
      if (
        slug.availability?.available === false ||
        !(session?.id && owner.selectedOwner)
      ) {
        showSubmitError(t, slug.availability?.available === false);
        return;
      }
      const [ownerType] = value.ownerKey.split(":") as [ResourceOwnerType];
      try {
        const resource = await createResource.mutateAsync({
          game_id: gameId,
          name: value.name,
          owner_id: owner.selectedOwner.id,
          owner_type: ownerType,
          resource_type: type,
          slug: value.slug,
          summary: value.summary,
        });
        toastManager.add({
          description: t("success.description"),
          title: t("success.title"),
          type: "success",
        });
        onSuccess?.();
        router.push(`/${resource.owner.handle}/${resource.slug}`);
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
      onDynamic: ({ value }) =>
        extractValidationErrors(resourceSchema.safeParse(value)),
    },
  });

  useEffect(() => {
    if (owner.ownerOptions.length === 0) {
      return;
    }
    owner.setSelectedOwnerKey((cur) =>
      cur && owner.ownerOptions.some((o) => o.key === cur)
        ? cur
        : owner.ownerOptions[0].key
    );
    form.setFieldValue(
      "ownerKey",
      form.state.values.ownerKey || owner.ownerOptions[0].key
    );
  }, [form, owner]);

  return { ...owner, ...slug, form, gameId, handleGameChange, session, t };
};

interface ResourceFormProps {
  type: ResourceType;
  onSuccess?: () => void;
  onCancel?: () => void;
  showCancelButton?: boolean;
  renderFooter?: (props: {
    isSubmitting: boolean;
    isDisabled: boolean;
    cancelButton: React.ReactNode;
    submitButton: React.ReactNode;
  }) => React.ReactNode;
}

export const ResourceForm = ({
  type,
  onSuccess,
  onCancel,
  showCancelButton = true,
  renderFooter,
}: ResourceFormProps) => {
  const state = useResourceFormLogic(type, onSuccess);
  const {
    availability,
    form,
    isAvailabilityError,
    isCheckingAvailability,
    isSlugUnavailable,
    isTeamsError,
    isValidSlug,
    ownerOptions,
    selectedOwner,
    session,
    setSlugInput,
    setSelectedOwnerKey,
    t,
  } = state;

  const ownerStatusMessage = useMemo(() => {
    if (state.isLoadingTeams || state.isFetchingTeams) {
      return t("form.owner.loading");
    }
    if (ownerOptions.length === 0) {
      return t("form.owner.empty");
    }
    return t("form.owner.description");
  }, [state.isFetchingTeams, state.isLoadingTeams, ownerOptions.length, t]);

  const resolvedOwnerKey = selectedOwner?.key ?? "";

  const handleNameChange = useCallback(
    (name: string) => {
      form.setFieldValue("name", name);
      const slug = name
        .toLowerCase()
        .replaceAll(/\s+/g, "-")
        .replaceAll(/[^a-z0-9-]/g, "");
      form.setFieldValue("slug", slug);
      setSlugInput(slug);
    },
    [form, setSlugInput]
  );

  const handleSlugChange = useCallback(
    (slug: string) => {
      form.setFieldValue("slug", slug);
      setSlugInput(slug);
    },
    [form, setSlugInput]
  );

  const handleFormSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      await form.handleSubmit();
    },
    [form]
  );

  const handleOwnerChange = useCallback(
    (value: string | null) => {
      if (!value) {
        return;
      }
      form.setFieldValue("ownerKey", value);
      setSelectedOwnerKey(value);
    },
    [form, setSelectedOwnerKey]
  );

  const renderSlugStatus = () => {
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

    if (availability?.available) {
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

  return (
    <Form
      aria-label={t("form.ariaLabel")}
      id="resource-form"
      noValidate
      onSubmit={handleFormSubmit}
    >
      <div className="flex flex-col gap-5">
        <ResourceGamePicker
          value={state.gameId}
          onChange={state.handleGameChange}
          label={t("form.game.label")}
        />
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

        <form.Field name="ownerKey">
          {(field) => (
            <Field
              dirty={field.state.meta.isDirty}
              invalid={!field.state.meta.isValid}
              name={field.name}
              touched={field.state.meta.isTouched}
            >
              <FieldLabel>{t("form.owner.label")}</FieldLabel>
              <Select
                onValueChange={handleOwnerChange}
                value={field.state.value || resolvedOwnerKey}
              >
                <SelectTrigger>
                  <SelectValue>
                    {ownerOptions.find(
                      (option) => option.key === field.state.value
                    )?.name ??
                      selectedOwner?.name ??
                      t("form.owner.placeholder")}
                  </SelectValue>
                </SelectTrigger>
                <SelectPopup>
                  {ownerOptions.map((option) => (
                    <SelectItem key={option.key} value={option.key}>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm">
                          {option.name}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          @{option.handle} ·{" "}
                          {option.type === "team"
                            ? t("form.owner.options.team")
                            : t("form.owner.options.personal")}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
              <FieldDescription>
                {ownerStatusMessage}
                {Boolean(isTeamsError) && (
                  <span className="ml-1 text-destructive-foreground">
                    {t("form.owner.error")}
                  </span>
                )}
              </FieldDescription>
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
              invalid={!field.state.meta.isValid || isSlugUnavailable}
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
                    handle:
                      selectedOwner?.handle || session?.username || "username",
                    slug: field.state.value || "my-resource",
                  })}
                </FieldDescription>
                {renderSlugStatus()}
              </div>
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
              <FieldLabel>{t("form.summary.label")}</FieldLabel>
              <FieldControl
                onBlur={field.handleBlur}
                onValueChange={field.handleChange}
                placeholder={t("form.summary.placeholder")}
                render={<Textarea />}
                required
                value={field.state.value}
              />
              <FieldDescription>{t("form.summary.hint")}</FieldDescription>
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
          isCheckingAvailability ||
          isSlugUnavailable;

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
          <Button disabled={isDisabled} form="resource-form" type="submit">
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
          <div className="mt-8 flex items-center justify-end gap-3">
            {cancelButton}
            {submitButton}
          </div>
        );
      })()}
    </Form>
  );
};
