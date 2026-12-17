"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";

import { CreationLayout } from "@/components/common/creation-layout";
import { Button } from "@/components/ui/button";
import { ResourceForm } from "@/features/resource/components/resource-form";
import { ResourceTypeSelector } from "@/features/resource/components/resource-type-selector";
import type { ResourceType } from "@/features/resource/types";

type Step = "type" | "basics";

const useResourceBasicsFooter = ({
  footerContainer,
  setCurrentStep,
  t,
}: {
  footerContainer: HTMLElement | null;
  setCurrentStep: React.Dispatch<React.SetStateAction<Step>>;
  t: ReturnType<typeof useTranslations>;
}) => {
  const handleBackToType = useCallback(() => {
    setCurrentStep("type");
  }, [setCurrentStep]);

  return useCallback(
    ({
      cancelButton,
      submitButton,
    }: {
      cancelButton: React.ReactNode;
      submitButton: React.ReactNode;
    }) =>
      footerContainer
        ? createPortal(
            <div className="flex w-full items-center justify-between">
              <Button onClick={handleBackToType} type="button" variant="ghost">
                <ArrowLeft className="size-4" />
                {t("form.back")}
              </Button>
              <div className="flex items-center gap-3">
                {cancelButton}
                {submitButton}
              </div>
            </div>,
            footerContainer
          )
        : null,
    [footerContainer, handleBackToType, t]
  );
};

export default function NewResourcePage() {
  const t = useTranslations("new.resource");
  const [currentStep, setCurrentStep] = useState<Step>("type");
  const [selectedType, setSelectedType] = useState<ResourceType | undefined>();
  const [footerContainer, setFooterContainer] = useState<HTMLElement | null>(
    null
  );

  const steps = [
    { id: "type", label: t("steps.type") },
    { id: "basics", label: t("steps.basics") },
  ];

  const handleContinueToBasics = useCallback(() => {
    if (selectedType) {
      setCurrentStep("basics");
    }
  }, [selectedType]);

  const renderBasicsFooter = useResourceBasicsFooter({
    footerContainer,
    setCurrentStep,
    t,
  });

  if (currentStep === "type" || !selectedType) {
    return (
      <CreationLayout
        currentStep="type"
        footer={
          <div className="flex w-full items-center justify-end">
            <Button
              disabled={!selectedType}
              onClick={handleContinueToBasics}
              type="button"
            >
              {t("form.continue")}
            </Button>
          </div>
        }
        steps={steps}
        title={t("title")}
      >
        <div className="flex flex-col gap-4">
          <div>
            <h2 className="font-semibold text-base">
              {t("typeSelection.heading")}
            </h2>
            <p className="mt-0.5 text-muted-foreground text-sm">
              {t("typeSelection.description")}
            </p>
          </div>
          <ResourceTypeSelector
            onSelect={setSelectedType}
            value={selectedType}
          />
        </div>
      </CreationLayout>
    );
  }

  return (
    <CreationLayout
      currentStep="basics"
      footer={<div className="w-full" ref={setFooterContainer} />}
      steps={steps}
      title={t("title")}
    >
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="font-semibold text-base">{t("form.heading")}</h2>
          <p className="mt-0.5 text-muted-foreground text-sm">
            {t("subtitle")}
          </p>
        </div>
        <ResourceForm
          renderFooter={renderBasicsFooter}
          showCancelButton={false}
          type={selectedType}
        />
      </div>
    </CreationLayout>
  );
}
