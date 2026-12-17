"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toastManager } from "@/components/ui/toast";
import { useSession } from "@/features/auth/queries";
import {
  useAcceptInvitation,
  useDeclineInvitation,
  useInvitation,
} from "@/features/team/queries";

const getInitials = (name: string): string =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

const formatExpiryDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return "已过期";
  }
  if (diffDays === 1) {
    return "1 天后过期";
  }
  return `${diffDays} 天后过期`;
};

const useInviteState = (token: string, enabled: boolean) => {
  const { invitation, isLoading, isError } = useInvitation(token, enabled);
  const [isAccepting, setIsAccepting] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);
  return {
    invitation,
    isAccepting,
    isDeclining,
    isError,
    isLoading,
    setIsAccepting,
    setIsDeclining,
  };
};

const useInviteActions = (token: string, enabled: boolean) => {
  const router = useRouter();
  const t = useTranslations("invite");
  const acceptInvitation = useAcceptInvitation();
  const declineInvitation = useDeclineInvitation();
  const {
    invitation,
    isLoading,
    isError,
    isAccepting,
    isDeclining,
    setIsAccepting,
    setIsDeclining,
  } = useInviteState(token, enabled);

  const handleAccept = useCallback(async () => {
    setIsAccepting(true);
    try {
      await acceptInvitation.mutateAsync({ token });
      toastManager.add({
        description: t("accept.success.description", {
          team: invitation?.team.name ?? "",
        }),
        title: t("accept.success.title"),
        type: "success",
      });
      router.push(`/${invitation?.team.slug ?? ""}`);
    } catch {
      toastManager.add({
        description: t("accept.error.description"),
        title: t("accept.error.title"),
        type: "error",
      });
      setIsAccepting(false);
    }
  }, [acceptInvitation, invitation, router, setIsAccepting, t, token]);

  const handleDecline = useCallback(async () => {
    setIsDeclining(true);
    try {
      await declineInvitation.mutateAsync({ token });
      toastManager.add({
        description: t("decline.success.description"),
        title: t("decline.success.title"),
        type: "success",
      });
      router.push("/");
    } catch {
      toastManager.add({
        description: t("decline.error.description"),
        title: t("decline.error.title"),
        type: "error",
      });
      setIsDeclining(false);
    }
  }, [declineInvitation, router, setIsDeclining, t, token]);

  const handleGoHome = useCallback(() => {
    router.push("/");
  }, [router]);

  return {
    handleAccept,
    handleDecline,
    handleGoHome,
    invitation,
    isAccepting,
    isDeclining,
    isError,
    isLoading,
    t,
  };
};

const AuthenticatedInvitePage = ({ token }: { token: string }) => {
  const {
    handleAccept,
    handleDecline,
    handleGoHome,
    invitation,
    isAccepting,
    isDeclining,
    isError,
    isLoading,
    t,
  } = useInviteActions(token, true);

  if (isLoading) {
    return (
      <div className="grid-border-color container flex min-h-minus-header items-center justify-center border-x bg-sidebar">
        <Spinner className="size-8 text-muted-foreground" />
      </div>
    );
  }

  if (isError || !invitation) {
    return (
      <div className="grid-border-color container flex min-h-minus-header flex-col items-center justify-center border-x bg-sidebar px-4">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
          initial={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.4 }}
        >
          <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-2xl bg-destructive/10">
            <svg
              className="size-8 text-destructive"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
            >
              <path
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 className="mb-2 font-semibold text-xl">{t("error.title")}</h1>
          <p className="mb-8 text-muted-foreground text-sm">
            {t("error.description")}
          </p>
          <Button onClick={handleGoHome} variant="outline">
            {t("error.backHome")}
          </Button>
        </motion.div>
      </div>
    );
  }

  const isExpired = new Date(invitation.expires_at) < new Date();

  return (
    <div className="grid-border-color container relative flex min-h-minus-header flex-col items-center justify-center overflow-hidden border-x px-4">
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="-translate-x-1/2 -translate-y-1/2 absolute top-0 left-1/2 h-150 w-150 rounded-full bg-linear-to-br from-primary/5 via-primary/3 to-transparent blur-3xl" />
        <div className="absolute right-0 bottom-0 h-100 w-100 translate-x-1/4 translate-y-1/4 rounded-full bg-linear-to-tl from-emerald-500/5 via-emerald-500/3 to-transparent blur-3xl" />
      </div>

      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md"
        initial={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] }}
      >
        {/* Card */}
        <div className="overflow-hidden rounded-2xl border bg-background shadow-black/5 shadow-xl">
          {/* Header with gradient */}
          <div className="relative border-b bg-linear-to-br from-neutral-50 to-neutral-100/50 px-6 py-8 dark:from-neutral-900 dark:to-neutral-800/50">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOCAxOC04LjA1OSAxOC0xOC04LjA1OS0xOC0xOC0xOHoiIHN0cm9rZT0iY3VycmVudENvbG9yIiBzdHJva2Utb3BhY2l0eT0iLjAyIi8+PC9nPjwvc3ZnPg==')] opacity-50" />

            <motion.div
              animate={{ opacity: 1, scale: 1 }}
              className="relative flex flex-col items-center"
              initial={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: 0.1, duration: 0.4 }}
            >
              {/* Team Avatar */}
              <div className="mb-4">
                <Avatar className="size-20 rounded-2xl border-4 border-background shadow-lg">
                  {invitation.team.avatar_url ? (
                    <AvatarImage
                      alt={invitation.team.name}
                      src={invitation.team.avatar_url}
                    />
                  ) : null}
                  <AvatarFallback className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 font-semibold text-lg text-primary-foreground">
                    {getInitials(invitation.team.name)}
                  </AvatarFallback>
                </Avatar>
              </div>

              {/* Team Name */}
              <h1 className="mb-1 text-center font-semibold text-xl">
                {invitation.team.name}
              </h1>
              {invitation.team.description ? (
                <p className="text-center text-muted-foreground text-sm">
                  {invitation.team.description}
                </p>
              ) : null}
            </motion.div>
          </div>

          {/* Content */}
          <div className="px-6 py-6">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              initial={{ opacity: 0, y: 10 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              {/* Inviter info */}
              <div className="mb-6 flex items-center gap-3 rounded-xl bg-muted/50 p-4">
                <Avatar className="size-10">
                  {invitation.inviter.avatar_url ? (
                    <AvatarImage
                      alt={invitation.inviter.name}
                      src={invitation.inviter.avatar_url}
                    />
                  ) : null}
                  <AvatarFallback>
                    {getInitials(invitation.inviter.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-medium">
                      {invitation.inviter.name}
                    </span>
                    <span className="text-muted-foreground">
                      {" "}
                      {t("invitedYou")}
                    </span>
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {t("asRole", { role: invitation.role.name })}
                  </p>
                </div>
              </div>

              {/* Message */}
              {invitation.message ? (
                <div className="mb-6 rounded-xl border bg-muted/30 p-4">
                  <p className="mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wider">
                    {t("message")}
                  </p>
                  <p className="text-sm leading-relaxed">
                    {invitation.message}
                  </p>
                </div>
              ) : null}

              {/* Expiry notice */}
              {isExpired ? null : (
                <p className="mb-6 text-center text-muted-foreground text-xs">
                  {formatExpiryDate(invitation.expires_at)}
                </p>
              )}

              {/* Actions */}
              {isExpired ? (
                <div className="text-center">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-2 text-destructive text-sm">
                    <svg
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {t("expired")}
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {t("expiredDescription")}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <Button
                    className="w-full"
                    disabled={isAccepting || isDeclining}
                    onClick={handleAccept}
                    size="lg"
                  >
                    {isAccepting ? (
                      <>
                        <Spinner className="mr-2 size-4" />
                        {t("accepting")}
                      </>
                    ) : (
                      t("acceptInvitation")
                    )}
                  </Button>
                  <Button
                    className="w-full"
                    disabled={isAccepting || isDeclining}
                    onClick={handleDecline}
                    size="lg"
                    variant="ghost"
                  >
                    {isDeclining ? (
                      <>
                        <Spinner className="mr-2 size-4" />
                        {t("declining")}
                      </>
                    ) : (
                      t("declineInvitation")
                    )}
                  </Button>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Footer */}
        <motion.p
          animate={{ opacity: 1 }}
          className="mt-6 text-center text-muted-foreground text-xs"
          initial={{ opacity: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
        >
          {t("footer")}
        </motion.p>
      </motion.div>
    </div>
  );
};

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const { data: session } = useSession();
  const t = useTranslations("invite");
  if (!session) {
    return (
      <div className="flex min-h-96 flex-col items-center justify-center gap-4">
        <p>{t("loginRequired")}</p>
        <Button render={<Link href="/sign-in" />}>{t("login")}</Button>
      </div>
    );
  }
  return <AuthenticatedInvitePage token={token} />;
}
