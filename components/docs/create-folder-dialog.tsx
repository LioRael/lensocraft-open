"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldControl,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toastManager } from "@/components/ui/toast";
import { useCreateFolder } from "@/features/resource/queries";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

interface CreateFolderDialogProps {
  resourceId: string;
  parentId?: string | null;
  children?: React.ReactNode;
  onSuccessAction?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
}

/* ---------------------------------------------------------------------------
 * Constants
 * --------------------------------------------------------------------------*/

const SLUG_WHITESPACE_REGEX = /[\s_]+/g;
const SLUG_NON_WORD_REGEX = /[^\w-]+/g;
const SLUG_MULTIPLE_DASH_REGEX = /--+/g;
const SLUG_LEADING_DASH_REGEX = /^-+/;
const SLUG_TRAILING_DASH_REGEX = /-+$/;
const SLUG_VALID_REGEX = /^[a-z0-9-]+$/;

/* ---------------------------------------------------------------------------
 * Helpers
 * --------------------------------------------------------------------------*/

const generateSlug = (title: string): string =>
  title
    .toLowerCase()
    .trim()
    .replace(SLUG_WHITESPACE_REGEX, "-")
    .replace(SLUG_NON_WORD_REGEX, "")
    .replace(SLUG_MULTIPLE_DASH_REGEX, "-")
    .replace(SLUG_LEADING_DASH_REGEX, "")
    .replace(SLUG_TRAILING_DASH_REGEX, "");

/* ---------------------------------------------------------------------------
 * Hooks
 * --------------------------------------------------------------------------*/

const useControlledOpen = (controlledOpen?: boolean) => {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  return { isControlled, open, setUncontrolledOpen };
};

const useFolderSchema = (t: (key: string) => string) =>
  useMemo(
    () =>
      z.object({
        slug: z
          .string()
          .min(1, t("validation.slugRequired"))
          .max(100, t("validation.slugTooLong"))
          .regex(SLUG_VALID_REGEX, t("validation.slugInvalid")),
        title: z
          .string()
          .min(1, t("validation.titleRequired"))
          .max(100, t("validation.titleTooLong")),
      }),
    [t]
  );

const useCreateFolderForm = ({
  parentId,
  isControlled,
  setUncontrolledOpen,
  onOpenChange,
  onSuccessAction,
  t,
  router,
  createFolderMutation,
  folderSchema,
}: {
  parentId: string | null;
  isControlled: boolean;
  setUncontrolledOpen: (open: boolean) => void;
  onOpenChange?: (open: boolean) => void;
  onSuccessAction?: () => void;
  t: (key: string) => string;
  router: ReturnType<typeof useRouter>;
  createFolderMutation: ReturnType<typeof useCreateFolder>;
  folderSchema: ReturnType<typeof useFolderSchema>;
}) => {
  const form = useForm({
    defaultValues: {
      slug: "",
      title: "",
    },
    onSubmit: async ({ value }) => {
      try {
        await createFolderMutation.mutateAsync({
          parent_folder_id: parentId,
          slug: value.slug,
          title: value.title,
        });

        toastManager.add({
          description: t("success.description"),
          title: t("success.title"),
          type: "success",
        });

        if (!isControlled) {
          setUncontrolledOpen(false);
        }
        onOpenChange?.(false);
        form.reset();
        router.refresh();
        onSuccessAction?.();
      } catch {
        toastManager.add({
          description: t("error.description"),
          title: t("error.title"),
          type: "error",
        });
      }
    },
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: {
      onChange: folderSchema,
    },
  });

  const handleTitleChange = useCallback(
    (title: string) => {
      form.setFieldValue("title", title);
      const currentSlug = form.getFieldValue("slug");
      const expectedSlug = generateSlug(form.getFieldValue("title"));
      if (!currentSlug || currentSlug === expectedSlug) {
        form.setFieldValue("slug", generateSlug(title));
      }
    },
    [form]
  );

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(isOpen);
      }
      onOpenChange?.(isOpen);
      if (!isOpen) {
        form.reset();
      }
    },
    [form, isControlled, onOpenChange, setUncontrolledOpen]
  );

  const handleFormSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      event.stopPropagation();
      await form.handleSubmit();
    },
    [form]
  );

  const handleSubmitClick = useCallback(async () => {
    await form.handleSubmit();
  }, [form]);

  return {
    form,
    handleFormSubmit,
    handleOpenChange,
    handleSubmitClick,
    handleTitleChange,
  };
};

/* ---------------------------------------------------------------------------
 * Component
 * --------------------------------------------------------------------------*/

export const CreateFolderDialog = ({
  resourceId,
  parentId = null,
  children,
  onSuccessAction,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
}: CreateFolderDialogProps) => {
  const t = useTranslations("docs.sidebar.folderDialog");
  const router = useRouter();
  const { isControlled, open, setUncontrolledOpen } =
    useControlledOpen(controlledOpen);
  const createFolderMutation = useCreateFolder(resourceId);
  const folderSchema = useFolderSchema(t);

  const {
    form,
    handleTitleChange,
    handleOpenChange,
    handleFormSubmit,
    handleSubmitClick,
  } = useCreateFolderForm({
    createFolderMutation,
    folderSchema,
    isControlled,
    onOpenChange,
    onSuccessAction,
    parentId,
    router,
    setUncontrolledOpen,
    t,
  });

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      {hideTrigger ? null : <DialogTrigger>{children}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <form className="flex flex-col gap-4" onSubmit={handleFormSubmit}>
            <form.Field name="title">
              {(field) => (
                <Field
                  dirty={field.state.meta.isDirty}
                  invalid={field.state.meta.errors.length > 0}
                  name={field.name}
                  touched={field.state.meta.isTouched}
                >
                  <FieldLabel>{t("fields.title.label")}</FieldLabel>
                  <FieldControl
                    autoFocus
                    onBlur={field.handleBlur}
                    onValueChange={handleTitleChange}
                    placeholder={t("fields.title.placeholder")}
                    render={<Input />}
                    value={field.state.value}
                  />
                  <FieldError match={field.state.meta.errors.length > 0}>
                    {field.state.meta.errors
                      .map((err) => err?.message)
                      .join(", ")}
                  </FieldError>
                </Field>
              )}
            </form.Field>

            <form.Field name="slug">
              {(field) => (
                <Field
                  dirty={field.state.meta.isDirty}
                  invalid={field.state.meta.errors.length > 0}
                  name={field.name}
                  touched={field.state.meta.isTouched}
                >
                  <FieldLabel>{t("fields.slug.label")}</FieldLabel>
                  <FieldControl
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    placeholder={t("fields.slug.placeholder")}
                    render={<Input />}
                    value={field.state.value}
                  />
                  <FieldError match={field.state.meta.errors.length > 0}>
                    {field.state.meta.errors
                      .map((err) => err?.message)
                      .join(", ")}
                  </FieldError>
                </Field>
              )}
            </form.Field>
          </form>
        </DialogPanel>
        <DialogFooter variant="bare">
          <DialogClose
            disabled={createFolderMutation.isPending}
            render={<Button variant="outline" />}
          >
            {t("cancel")}
          </DialogClose>
          <Button
            disabled={createFolderMutation.isPending}
            onClick={handleSubmitClick}
          >
            {createFolderMutation.isPending ? (
              <>
                <Spinner className="mr-2" />
                {t("creating")}
              </>
            ) : (
              t("create")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
