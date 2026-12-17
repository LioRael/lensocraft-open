"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { LayeredCard } from "@/components/common/layered-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface Step {
  id: string;
  label: string;
  path?: string;
}

interface CreationLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
  title: string;
  steps?: Step[];
  currentStep?: string;
  showCloseButton?: boolean;
  onClose?: () => void;
}

const GridDecoration = ({
  cardRef,
}: {
  cardRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const [cardBounds, setCardBounds] = useState<{
    top: number;
    bottom: number;
    left: number;
    right: number;
  } | null>(null);

  useEffect(() => {
    const updateBounds = () => {
      if (cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect();
        setCardBounds({
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
          top: rect.top,
        });
      }
    };

    updateBounds();
    window.addEventListener("resize", updateBounds);
    window.addEventListener("scroll", updateBounds);

    // Use ResizeObserver for more accurate tracking
    const resizeObserver = new ResizeObserver(updateBounds);
    if (cardRef.current) {
      resizeObserver.observe(cardRef.current);
    }

    return () => {
      window.removeEventListener("resize", updateBounds);
      window.removeEventListener("scroll", updateBounds);
      resizeObserver.disconnect();
    };
  }, [cardRef]);

  if (!cardBounds) {
    return null;
  }

  // Gap between card and lines
  const padding = 28;

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      {/* Vertical dashed lines - aligned to card edges */}
      <div
        className="grid-border-color absolute inset-y-0 w-px border-l border-dashed"
        style={{ left: cardBounds.left - padding }}
      />
      <div
        className="grid-border-color absolute inset-y-0 w-px border-l border-dashed"
        style={{ left: cardBounds.right + padding }}
      />

      {/* Horizontal dashed lines - aligned to card edges */}
      <div
        className="grid-border-color absolute inset-x-0 h-px border-t border-dashed"
        style={{ top: cardBounds.top - padding }}
      />
      <div
        className="grid-border-color absolute inset-x-0 h-px border-t border-dashed"
        style={{ top: cardBounds.bottom + padding }}
      />

      {/* Corner dots - at intersections */}
      <div
        className="-translate-x-1/2 -translate-y-1/2 absolute size-1.5 rounded-full bg-border"
        style={{
          left: cardBounds.left - padding,
          top: cardBounds.top - padding,
        }}
      />
      <div
        className="-translate-x-1/2 -translate-y-1/2 absolute size-1.5 rounded-full bg-border"
        style={{
          left: cardBounds.right + padding,
          top: cardBounds.top - padding,
        }}
      />
      <div
        className="-translate-x-1/2 -translate-y-1/2 absolute size-1.5 rounded-full bg-border"
        style={{
          left: cardBounds.left - padding,
          top: cardBounds.bottom + padding,
        }}
      />
      <div
        className="-translate-x-1/2 -translate-y-1/2 absolute size-1.5 rounded-full bg-border"
        style={{
          left: cardBounds.right + padding,
          top: cardBounds.bottom + padding,
        }}
      />
    </div>
  );
};

const StepIndicator = ({
  steps,
  currentStep,
}: {
  steps: Step[];
  currentStep: string;
}) => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep);

  return (
    <nav aria-label="Progress" className="flex flex-col gap-3">
      {steps.map((step, index) => {
        const isActive = step.id === currentStep;
        const isCompleted = index < currentIndex;
        const isInactive = !(isActive || isCompleted);

        return (
          <div className="flex items-center gap-2.5" key={step.id}>
            <div
              className={cn(
                "size-1.5 rounded-full transition-colors",
                isActive ? "bg-foreground" : null,
                isCompleted ? "bg-foreground/60" : null,
                isInactive ? "bg-muted-foreground/30" : null
              )}
            />
            <span
              className={cn(
                "text-sm transition-colors",
                isActive ? "font-medium text-foreground" : null,
                isCompleted ? "text-muted-foreground" : null,
                isInactive ? "text-muted-foreground/60" : null
              )}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </nav>
  );
};

export const CreationLayout = ({
  children,
  footer,
  title,
  steps,
  currentStep,
  showCloseButton = true,
  onClose,
}: CreationLayoutProps) => {
  const pathname = usePathname();
  const t = useTranslations("common");
  const cardRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const handleScroll = useCallback((event: React.UIEvent<HTMLDivElement>) => {
    const target = event.target as HTMLDivElement;
    setIsScrolled(target.scrollTop > 0);
  }, []);

  const resolvedCurrentStep =
    currentStep ||
    steps?.find((s) => s.path === pathname)?.id ||
    steps?.[0]?.id;

  return (
    <div className="relative flex min-h-svh flex-col bg-sidebar">
      <GridDecoration cardRef={cardRef} />

      {/* Close button */}
      {showCloseButton ? (
        <div className="absolute top-4 right-4 z-10 sm:top-8 sm:right-8">
          <Link
            aria-label={t("close")}
            className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            href="/"
            onClick={onClose}
          >
            <X className="size-5" />
          </Link>
        </div>
      ) : null}

      {/* Main content area */}
      <div className="relative z-0 flex flex-1 items-start justify-center px-4 pt-24 pb-16">
        <div className="grid w-full max-w-5xl items-start gap-8 lg:grid-cols-[1fr_minmax(0,520px)_1fr] lg:gap-12">
          {/* Left: Title */}
          <div className="-translate-x-5 hidden justify-end whitespace-nowrap font-medium text-base text-neutral-900 lg:flex dark:text-white">
            <h1 className="text-right text-muted-foreground">{title}</h1>
          </div>

          {/* Center: Content card */}
          <div className="w-full">
            <LayeredCard ref={cardRef}>
              <div className="relative">
                {/* Top scroll mask */}
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 z-10 h-8 rounded-2xl bg-linear-to-b from-background to-transparent transition-opacity duration-200",
                    isScrolled ? "opacity-100" : "opacity-0"
                  )}
                />
                <ScrollArea
                  className="-m-px max-h-[calc(100vh-300px)] rounded-t-2xl rounded-b-xl border bg-background px-4 py-6 before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] max-lg:before:hidden sm:px-6 lg:rounded-t-2xl lg:rounded-b-xl lg:p-8 dark:bg-zinc-800 dark:before:shadow-[0_-1px_--theme(--color-white/8%)]"
                  onScroll={handleScroll}
                >
                  {children}
                </ScrollArea>
              </div>
              {footer ? (
                <LayeredCard.Footer className="justify-end py-2">
                  {footer}
                </LayeredCard.Footer>
              ) : null}
            </LayeredCard>
          </div>

          {/* Right: Step indicator */}
          <div className="hidden translate-x-5 lg:flex">
            {steps !== undefined && resolvedCurrentStep !== undefined ? (
              <StepIndicator currentStep={resolvedCurrentStep} steps={steps} />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export { GridDecoration, StepIndicator };
