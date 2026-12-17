"use client";

import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { HTTPError } from "ky";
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
import { toastManager } from "@/components/ui/toast";
import { registerMutationOptions } from "@/features/auth/mutations";
import type { ApiErrorResponse } from "@/features/auth/types";

interface SignUpFormValues {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

const defaultValues: SignUpFormValues = {
  confirmPassword: "",
  email: "",
  password: "",
  username: "",
};

export default function SignUpPage() {
  const router = useRouter();
  const t = useTranslations("auth.signUp");

  const registerMutation = useMutation({
    ...registerMutationOptions,
    onError: async (error) => {
      let errorMessage = t("errors.signUpFailedDescription");

      if (error instanceof HTTPError) {
        try {
          const errorData = (await error.response.json()) as ApiErrorResponse;
          const errorCode = errorData.error?.code;

          if (errorCode) {
            const translatedMessage = t.raw(`errors.${errorCode}`);
            if (typeof translatedMessage === "string") {
              errorMessage = translatedMessage;
            }
          }
        } catch {
          // JSON 解析失败，使用默认错误消息
        }
      }

      toastManager.add({
        description: errorMessage,
        title: t("errors.signUpFailedTitle"),
        type: "error",
      });
    },
    onSuccess: () => {
      toastManager.add({
        description: t("success.signUpSuccessDescription"),
        title: t("success.signUpSuccessTitle"),
        type: "success",
      });
      router.push("/");
    },
  });

  const signUpSchema = useMemo(
    () =>
      z
        .object({
          confirmPassword: z
            .string()
            .min(1, t("errors.confirmPasswordRequired")),
          email: z.email(t("errors.emailInvalid")),
          password: z.string().min(12, t("errors.passwordLength")),
          username: z.string().trim().min(1, t("errors.usernameRequired")),
        })
        .refine((values) => values.password === values.confirmPassword, {
          message: t("errors.passwordMismatch"),
          path: ["confirmPassword"],
        }),
    [t]
  );

  const form = useForm({
    defaultValues,
    onSubmit: ({ value }) => {
      registerMutation.mutate({
        email: value.email,
        password: value.password,
        password_confirm: value.confirmPassword,
        username: value.username,
      });
    },
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: {
      onDynamic: ({ value }) => {
        const result = signUpSchema.safeParse(value);

        if (result.success) {
          return;
        }

        const flattened = z.treeifyError(result.error);
        const errors: Partial<Record<keyof SignUpFormValues, string>> = {};
        for (const [key, property] of Object.entries(
          flattened.properties ?? {}
        )) {
          const firstMessage = property?.errors?.[0];
          if (typeof firstMessage === "string") {
            errors[key as keyof SignUpFormValues] = firstMessage;
          }
        }

        return { fields: errors, form: errors };
      },
    },
  });

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      await form.handleSubmit();
    },
    [form]
  );

  return (
    <Form aria-label={t("form.ariaLabel")} noValidate onSubmit={handleSubmit}>
      <form.Field name="username">
        {(field) => (
          <Field
            dirty={field.state.meta.isDirty}
            invalid={!field.state.meta.isValid}
            name={field.name}
            touched={field.state.meta.isTouched}
          >
            <FieldLabel>{t("form.username.label")}</FieldLabel>
            <FieldControl
              autoComplete="username"
              onBlur={field.handleBlur}
              onValueChange={field.handleChange}
              placeholder={t("form.username.placeholder")}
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

      <form.Field name="email">
        {(field) => (
          <Field
            dirty={field.state.meta.isDirty}
            invalid={!field.state.meta.isValid}
            name={field.name}
            touched={field.state.meta.isTouched}
          >
            <FieldLabel>{t("form.email.label")}</FieldLabel>
            <FieldControl
              autoComplete="email"
              onBlur={field.handleBlur}
              onValueChange={field.handleChange}
              placeholder={t("form.email.placeholder")}
              render={<Input />}
              required
              type="email"
              value={field.state.value}
            />
            <FieldDescription>{t("form.email.description")}</FieldDescription>
            <FieldError match={!field.state.meta.isValid}>
              {field.state.meta.errors.join(", ")}
            </FieldError>
          </Field>
        )}
      </form.Field>

      <form.Field name="password">
        {(field) => (
          <Field
            dirty={field.state.meta.isDirty}
            invalid={!field.state.meta.isValid}
            name={field.name}
            touched={field.state.meta.isTouched}
          >
            <FieldLabel>{t("form.password.label")}</FieldLabel>
            <FieldControl
              autoComplete="new-password"
              minLength={8}
              onBlur={field.handleBlur}
              onValueChange={field.handleChange}
              placeholder={t("form.password.placeholder")}
              render={<Input className="font-inter" />}
              required
              type="password"
              value={field.state.value}
            />
            <FieldError match={!field.state.meta.isValid}>
              {field.state.meta.errors.join(", ")}
            </FieldError>
          </Field>
        )}
      </form.Field>

      <form.Field name="confirmPassword">
        {(field) => (
          <Field
            dirty={field.state.meta.isDirty}
            invalid={!field.state.meta.isValid}
            name={field.name}
            touched={field.state.meta.isTouched}
          >
            <FieldLabel>{t("form.confirmPassword.label")}</FieldLabel>
            <FieldControl
              autoComplete="new-password"
              minLength={8}
              onBlur={field.handleBlur}
              onValueChange={field.handleChange}
              placeholder={t("form.confirmPassword.placeholder")}
              render={<Input className="font-inter" />}
              required
              type="password"
              value={field.state.value}
            />
            <FieldError match={!field.state.meta.isValid}>
              {field.state.meta.errors.join(", ")}
            </FieldError>
          </Field>
        )}
      </form.Field>

      <Button
        className="mt-1 w-full"
        disabled={form.state.isSubmitting}
        type="submit"
      >
        {t("form.submit")}
      </Button>
    </Form>
  );
}
