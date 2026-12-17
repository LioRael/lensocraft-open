"use client";

import { Meter as MeterPrimitive } from "@base-ui/react/meter";

import { cn } from "@/lib/utils";

const MeterTrack = ({ className, ...props }: MeterPrimitive.Track.Props) => (
  <MeterPrimitive.Track
    className={cn("block h-2 w-full overflow-hidden bg-input", className)}
    data-slot="meter-track"
    {...props}
  />
);

const MeterIndicator = ({
  className,
  ...props
}: MeterPrimitive.Indicator.Props) => (
  <MeterPrimitive.Indicator
    className={cn("bg-primary transition-all duration-500", className)}
    data-slot="meter-indicator"
    {...props}
  />
);

const Meter = ({
  className,
  children,
  ...props
}: MeterPrimitive.Root.Props) => (
  <MeterPrimitive.Root
    className={cn("flex w-full flex-col gap-2", className)}
    {...props}
  >
    {children || (
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    )}
  </MeterPrimitive.Root>
);

const MeterLabel = ({ className, ...props }: MeterPrimitive.Label.Props) => (
  <MeterPrimitive.Label
    className={cn("font-medium text-sm", className)}
    data-slot="meter-label"
    {...props}
  />
);

const MeterValue = ({ className, ...props }: MeterPrimitive.Value.Props) => (
  <MeterPrimitive.Value
    className={cn("text-sm tabular-nums", className)}
    data-slot="meter-value"
    {...props}
  />
);

export { Meter, MeterLabel, MeterTrack, MeterIndicator, MeterValue };
