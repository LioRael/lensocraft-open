"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";

import { CreationLayout } from "@/components/common/creation-layout";
import { TeamForm } from "@/features/team/components/team-form";
import { TeamInviteForm } from "@/features/team/components/team-invite-form";

type Step = "details" | "members" | "settings";

const useTeamCreationFooters = (footerContainer: HTMLElement | null) => {
  const renderTeamFormFooter = useCallback(
    ({
      cancelButton,
      submitButton,
    }: {
      cancelButton: React.ReactNode;
      submitButton: React.ReactNode;
    }) =>
      footerContainer
        ? createPortal(
            <>
              {cancelButton}
              {submitButton}
            </>,
            footerContainer
          )
        : null,
    [footerContainer]
  );

  const renderInviteFormFooter = useCallback(
    ({
      skipButton,
      submitButton,
    }: {
      skipButton: React.ReactNode;
      submitButton: React.ReactNode;
    }) =>
      footerContainer
        ? createPortal(
            <>
              {skipButton}
              {submitButton}
            </>,
            footerContainer
          )
        : null,
    [footerContainer]
  );

  return { renderInviteFormFooter, renderTeamFormFooter };
};

export default function NewTeamPage() {
  const t = useTranslations("new.team");
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<Step>("details");
  const [createdTeamSlug, setCreatedTeamSlug] = useState<string | null>(null);
  const [footerContainer, setFooterContainer] = useState<HTMLElement | null>(
    null
  );

  const steps = [
    { id: "details", label: t("steps.details") },
    { id: "members", label: t("steps.members") },
    { id: "settings", label: t("steps.settings") },
  ];

  const handleTeamCreated = useCallback((teamSlug: string) => {
    setCreatedTeamSlug(teamSlug);
    setCurrentStep("members");
  }, []);

  const goToCreatedTeam = useCallback(() => {
    if (createdTeamSlug) {
      router.push(`/${createdTeamSlug}`);
    }
  }, [createdTeamSlug, router]);
  const { renderTeamFormFooter, renderInviteFormFooter } =
    useTeamCreationFooters(footerContainer);

  return (
    <CreationLayout
      currentStep={currentStep}
      footer={<div className="flex gap-2" ref={setFooterContainer} />}
      steps={steps}
      title={t("title")}
    >
      <div className="flex flex-col gap-4">
        {currentStep === "details" ? (
          <>
            <div>
              <h2 className="font-semibold text-base">{t("form.heading")}</h2>
              <p className="mt-0.5 text-muted-foreground text-sm">
                {t("subtitle")}
              </p>
            </div>
            <TeamForm
              onSuccess={handleTeamCreated}
              renderFooter={renderTeamFormFooter}
              showCancelButton={false}
            />
          </>
        ) : null}

        {currentStep === "members" && createdTeamSlug ? (
          <>
            <div>
              <h2 className="font-semibold text-base">
                {t("invite.form.heading")}
              </h2>
              <p className="mt-0.5 text-muted-foreground text-sm">
                {t("invite.subtitle")}
              </p>
            </div>
            <TeamInviteForm
              onSkip={goToCreatedTeam}
              onSuccess={goToCreatedTeam}
              renderFooter={renderInviteFormFooter}
              showCancelButton={false}
              teamSlug={createdTeamSlug}
            />
          </>
        ) : null}
      </div>
    </CreationLayout>
  );
}
