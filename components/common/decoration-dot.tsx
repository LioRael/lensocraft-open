import { cn } from "@/lib/utils";

export const DecorationDot = ({
  className,
  bottom = false,
}: {
  className?: string;
  bottom?: boolean;
}) => (
  <div
    aria-hidden="true"
    className={cn(
      "before:-ml-1 after:-mr-1 container pointer-events-none invisible fixed inset-0 z-45 before:absolute before:left-0 before:z-1 before:size-2 before:rounded-[2px] before:border before:border-border before:bg-popover before:bg-clip-padding before:shadow-xs after:absolute after:right-0 after:z-1 after:size-2 after:rounded-[2px] after:border after:border-border after:bg-background after:bg-clip-padding after:shadow-xs min-[1428px]:visible",
      bottom
        ? ""
        : "before:top-[calc(var(--header-height)-4.5px)] after:top-[calc(var(--header-height)-4.5px)]",
      className
    )}
  />
);
