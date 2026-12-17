import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { RefObject } from "react";

import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
 * Style constants
 * --------------------------------------------------------------------------*/

export const cardShellClass =
  "after:-inset-[5px] after:-z-1 relative flex min-w-0 flex-1 flex-col bg-neutral-100/70 dark:bg-neutral-900 bg-clip-padding shadow-black/5 shadow-sm after:pointer-events-none after:absolute after:rounded-[calc(var(--radius-2xl)+4px)] after:border after:border-border/50 after:bg-clip-padding rounded-2xl lg:border dark:after:bg-background/72";

export const cardInnerClass =
  "-m-px border bg-background dark:bg-zinc-800 px-4 py-6 before:pointer-events-none rounded-t-2xl rounded-b-xl before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] max-lg:before:hidden sm:px-6 lg:rounded-t-2xl lg:rounded-b-xl lg:p-8 dark:before:shadow-[0_-1px_--theme(--color-white/8%)]";

/* ---------------------------------------------------------------------------
 * LayeredCard.Root
 * --------------------------------------------------------------------------*/

interface LayeredCardRootProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardRoot = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardRootProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div className={cn(cardShellClass, className)} ref={ref} {...props}>
    {children}
  </div>
);
LayeredCardRoot.displayName = "LayeredCard";

/* ---------------------------------------------------------------------------
 * LayeredCard.Content
 * --------------------------------------------------------------------------*/

interface LayeredCardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
}

const LayeredCardContent = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardContentProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div className={cn(cardInnerClass, className)} ref={ref} {...props}>
    {children}
  </div>
);
LayeredCardContent.displayName = "LayeredCard.Content";

/* ---------------------------------------------------------------------------
 * LayeredCard.Header
 * --------------------------------------------------------------------------*/

interface LayeredCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardHeader = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardHeaderProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div className={cn("flex gap-4", className)} ref={ref} {...props}>
    {children}
  </div>
);
LayeredCardHeader.displayName = "LayeredCard.Header";

/* ---------------------------------------------------------------------------
 * LayeredCard.Thumbnail
 * --------------------------------------------------------------------------*/

interface LayeredCardThumbnailProps extends React.HTMLAttributes<HTMLDivElement> {
  accent?: string;
  icon?: React.ReactNode;
  href?: Route;
}

const LayeredCardThumbnail = ({
  accent,
  icon,
  href,
  className,
  ref,
  ...props
}: LayeredCardThumbnailProps & { ref?: RefObject<HTMLDivElement | null> }) => {
  const content = (
    <div
      className={cn(
        "relative size-20 shrink-0 overflow-hidden rounded-xl bg-linear-to-br",
        className
      )}
      ref={ref}
      {...props}
    >
      {accent ? (
        <div
          className={cn(
            "absolute inset-px rounded-[0.875rem] bg-linear-to-br",
            accent
          )}
        />
      ) : null}
      <div className="absolute inset-px rounded-[0.875rem] border border-white/20 mix-blend-overlay" />
      {icon ? (
        <div className="relative flex h-full w-full items-center justify-center">
          {icon}
        </div>
      ) : null}
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
};
LayeredCardThumbnail.displayName = "LayeredCard.Thumbnail";

/* ---------------------------------------------------------------------------
 * LayeredCard.Body
 * --------------------------------------------------------------------------*/

interface LayeredCardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardBody = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardBodyProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div
    className={cn("flex min-w-0 flex-1 flex-col gap-2", className)}
    ref={ref}
    {...props}
  >
    {children}
  </div>
);
LayeredCardBody.displayName = "LayeredCard.Body";

/* ---------------------------------------------------------------------------
 * LayeredCard.Title
 * --------------------------------------------------------------------------*/

interface LayeredCardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  children: React.ReactNode;
  href?: Route;
}

const LayeredCardTitle = ({
  children,
  href,
  className,
  ref,
  ...props
}: LayeredCardTitleProps & {
  ref?: RefObject<HTMLHeadingElement | null>;
}) => {
  const content = href ? <Link href={href}>{children}</Link> : children;

  return (
    <h3
      className={cn("font-semibold text-lg leading-tight", className)}
      ref={ref}
      {...props}
    >
      {content}
    </h3>
  );
};
LayeredCardTitle.displayName = "LayeredCard.Title";

/* ---------------------------------------------------------------------------
 * LayeredCard.Description
 * --------------------------------------------------------------------------*/

interface LayeredCardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children: React.ReactNode;
}

const LayeredCardDescription = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardDescriptionProps & {
  ref?: RefObject<HTMLParagraphElement | null>;
}) => (
  <p
    className={cn("text-muted-foreground text-sm leading-relaxed", className)}
    ref={ref}
    {...props}
  >
    {children}
  </p>
);
LayeredCardDescription.displayName = "LayeredCard.Description";

/* ---------------------------------------------------------------------------
 * LayeredCard.Tags
 * --------------------------------------------------------------------------*/

interface LayeredCardTagsProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardTags = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardTagsProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div
    className={cn("flex flex-wrap items-center gap-1.5", className)}
    ref={ref}
    {...props}
  >
    {children}
  </div>
);
LayeredCardTags.displayName = "LayeredCard.Tags";

/* ---------------------------------------------------------------------------
 * LayeredCard.Note
 * --------------------------------------------------------------------------*/

interface LayeredCardNoteProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  icon?: React.ReactNode;
}

const LayeredCardNote = ({
  children,
  icon,
  className,
  ref,
  ...props
}: LayeredCardNoteProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div
    className={cn(
      "flex flex-wrap items-center gap-2 font-semibold text-emerald-700 text-xs uppercase tracking-[0.08em] dark:text-emerald-300",
      className
    )}
    ref={ref}
    {...props}
  >
    {icon}
    {children}
  </div>
);
LayeredCardNote.displayName = "LayeredCard.Note";

/* ---------------------------------------------------------------------------
 * LayeredCard.Action
 * --------------------------------------------------------------------------*/

interface LayeredCardActionProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardAction = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardActionProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div className={cn("shrink-0", className)} ref={ref} {...props}>
    {children}
  </div>
);
LayeredCardAction.displayName = "LayeredCard.Action";

/* ---------------------------------------------------------------------------
 * LayeredCard.Footer
 * --------------------------------------------------------------------------*/

interface LayeredCardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardFooter = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardFooterProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div
    className={cn(
      "flex items-center gap-2 px-4 py-4 lg:rounded-b-2xl lg:px-6",
      className
    )}
    ref={ref}
    {...props}
  >
    {children}
  </div>
);
LayeredCardFooter.displayName = "LayeredCard.Footer";

/* ---------------------------------------------------------------------------
 * LayeredCard.Stat
 * --------------------------------------------------------------------------*/

interface LayeredCardStatProps extends React.HTMLAttributes<HTMLDivElement> {
  icon: LucideIcon;
  label: string;
  value: string;
}

const LayeredCardStat = ({
  icon: Icon,
  label,
  value,
  className,
  ref,
  ...props
}: LayeredCardStatProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div
    className={cn(
      "flex items-center gap-1 text-muted-foreground text-sm",
      className
    )}
    ref={ref}
    {...props}
  >
    <Icon className="size-4" />
    <span className="font-semibold text-foreground">{value}</span>
    <span className="text-muted-foreground/80">{label}</span>
  </div>
);
LayeredCardStat.displayName = "LayeredCard.Stat";

/* ---------------------------------------------------------------------------
 * LayeredCard.Stats
 * --------------------------------------------------------------------------*/

interface LayeredCardStatsProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardStats = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardStatsProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div
    className={cn("flex items-center gap-2", className)}
    ref={ref}
    {...props}
  >
    {children}
  </div>
);
LayeredCardStats.displayName = "LayeredCard.Stats";

/* ---------------------------------------------------------------------------
 * LayeredCard.Badges
 * --------------------------------------------------------------------------*/

interface LayeredCardBadgesProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const LayeredCardBadges = ({
  children,
  className,
  ref,
  ...props
}: LayeredCardBadgesProps & { ref?: RefObject<HTMLDivElement | null> }) => (
  <div
    className={cn("ms-auto flex flex-wrap items-center gap-2", className)}
    ref={ref}
    {...props}
  >
    {children}
  </div>
);
LayeredCardBadges.displayName = "LayeredCard.Badges";

/* ---------------------------------------------------------------------------
 * Compound Component Export
 * --------------------------------------------------------------------------*/

export const LayeredCard = Object.assign(LayeredCardRoot, {
  Action: LayeredCardAction,
  Badges: LayeredCardBadges,
  Body: LayeredCardBody,
  Content: LayeredCardContent,
  Description: LayeredCardDescription,
  Footer: LayeredCardFooter,
  Header: LayeredCardHeader,
  Note: LayeredCardNote,
  Stat: LayeredCardStat,
  Stats: LayeredCardStats,
  Tags: LayeredCardTags,
  Thumbnail: LayeredCardThumbnail,
  Title: LayeredCardTitle,
});
