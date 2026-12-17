"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toastManager } from "@/components/ui/toast";
import { useVerifyEmail } from "@/features/auth/mutations";
import { sessionOptions } from "@/features/auth/queries";

export default function VerifyEmailPage() {
  const router = useRouter();
  const params = useParams<{ token: string }>();
  const t = useTranslations("auth.verifyEmail");
  const queryClient = useQueryClient();
  const verifyEmailMutation = useVerifyEmail();
  const [verificationStatus, setVerificationStatus] = useState<
    "verifying" | "success" | "error"
  >("verifying");

  const { token } = params;

  const handleGoHome = useCallback(() => {
    router.push("/");
  }, [router]);

  useEffect(() => {
    if (!token) {
      setVerificationStatus("error");
      return;
    }

    const verify = async () => {
      try {
        await verifyEmailMutation(token);
        setVerificationStatus("success");
        queryClient.invalidateQueries(sessionOptions);
        toastManager.add({
          description: t("success.description"),
          title: t("success.title"),
          type: "success",
        });
        setTimeout(() => {
          router.push("/");
          router.refresh();
        }, 2000);
      } catch {
        setVerificationStatus("error");
        toastManager.add({
          description: t("error.description"),
          title: t("error.title"),
          type: "error",
        });
      }
    };

    verify();
  }, [token, verifyEmailMutation, queryClient, router, t]);

  return (
    <div className="grid-border-color container flex min-h-minus-header flex-col items-center justify-center gap-6 border-x text-center">
      {verificationStatus === "verifying" && (
        <>
          <Spinner className="size-12" />
          <div>
            <h1 className="mb-2 font-heading font-semibold text-2xl">
              {t("verifying.title")}
            </h1>
            <p className="text-muted-foreground">
              {t("verifying.description")}
            </p>
          </div>
        </>
      )}

      {verificationStatus === "success" && (
        <>
          <div className="flex size-16 items-center justify-center rounded-full bg-success/10">
            <svg
              className="size-8 text-success"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                d="M5 13l4 4L19 7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="mb-2 font-heading font-semibold text-2xl">
              {t("success.title")}
            </h1>
            <p className="text-muted-foreground">{t("success.description")}</p>
          </div>
        </>
      )}

      {verificationStatus === "error" && (
        <>
          <div className="flex size-16 items-center justify-center rounded-full bg-danger/10">
            <svg
              className="size-8 text-danger"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                d="M6 18L18 6M6 6l12 12"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="mb-2 font-heading font-semibold text-2xl">
              {t("error.title")}
            </h1>
            <p className="text-muted-foreground">{t("error.description")}</p>
          </div>
          <Button onClick={handleGoHome}>{t("error.cta")}</Button>
        </>
      )}
    </div>
  );
}
