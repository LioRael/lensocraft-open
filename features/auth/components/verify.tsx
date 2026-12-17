"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useCallback } from "react";

import { MenuItem } from "@/components/ui/menu";
import { toastManager } from "@/components/ui/toast";
import { resendVerificationEmailMutationOptions } from "@/features/auth/mutations";

export const Verify = ({
  children,
  email,
}: {
  children?: React.ReactNode;
  email: string;
}) => {
  const t = useTranslations("header");

  const { mutate } = useMutation({
    ...resendVerificationEmailMutationOptions,
    onError: () => {
      toastManager.add({
        description: t("verificationEmailFailed"),
        type: "error",
      });
    },
    onSuccess: () => {
      toastManager.add({
        description: t("verificationEmailSent"),
        type: "success",
      });
    },
  });

  const handleVerify = useCallback(() => {
    mutate(email);
  }, [email, mutate]);

  return <MenuItem onClick={handleVerify}>{children}</MenuItem>;
};
