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
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toastManager } from "@/components/ui/toast";
import { loginMutationOptions } from "@/features/auth/mutations";
import type { ApiErrorResponse } from "@/features/auth/types";

interface SignInFormValues {
  identifier: string;
  password: string;
}

const defaultValues: SignInFormValues = {
  identifier: "",
  password: "",
};

export default function SignInPage() {
  const router = useRouter();
  const t = useTranslations("auth.signIn");

  const loginMutation = useMutation({
    ...loginMutationOptions,
    onError: async (error) => {
      let errorMessage = t("errors.signInFailedDescription");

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
        title: t("errors.signInFailedTitle"),
        type: "error",
      });
    },
    onSuccess: () => {
      toastManager.add({
        description: t("success.signInSuccessDescription"),
        title: t("success.signInSuccessTitle"),
        type: "success",
      });
      router.push("/");
    },
  });

  const signInSchema = useMemo(
    () =>
      z.object({
        identifier: z.string().trim().min(1, t("errors.identifierRequired")),
        password: z.string().min(1, t("errors.passwordRequired")),
      }),
    [t]
  );

  const form = useForm({
    defaultValues,
    onSubmit: ({ value }) => {
      loginMutation.mutate({
        identifier: value.identifier,
        password: value.password,
      });
    },
    validationLogic: revalidateLogic({
      mode: "submit",
      modeAfterSubmission: "change",
    }),
    validators: {
      onDynamic: ({ value }) => {
        const result = signInSchema.safeParse(value);

        if (result.success) {
          return;
        }

        const flattened = z.treeifyError(result.error);
        const errors: Partial<Record<keyof SignInFormValues, string>> = {};
        for (const [key, property] of Object.entries(
          flattened.properties ?? {}
        )) {
          const firstMessage = property?.errors?.[0];
          if (typeof firstMessage === "string") {
            errors[key as keyof SignInFormValues] = firstMessage;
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
      <form.Field name="identifier">
        {(field) => (
          <Field
            dirty={field.state.meta.isDirty}
            invalid={!field.state.meta.isValid}
            name={field.name}
            touched={field.state.meta.isTouched}
          >
            <FieldLabel>{t("form.identifier.label")}</FieldLabel>
            <FieldControl
              autoComplete="username"
              onBlur={field.handleBlur}
              onValueChange={field.handleChange}
              placeholder={t("form.identifier.placeholder")}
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
              autoComplete="current-password"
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
