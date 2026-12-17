"use client";

import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";

import { cn } from "@/lib/utils";

const Fieldset = ({ className, ...props }: FieldsetPrimitive.Root.Props) => (
  <FieldsetPrimitive.Root
    className={cn("flex w-full max-w-64 flex-col gap-6", className)}
    data-slot="fieldset"
    {...props}
  />
);
const FieldsetLegend = ({
  className,
  ...props
}: FieldsetPrimitive.Legend.Props) => (
  <FieldsetPrimitive.Legend
    className={cn("font-semibold", className)}
    data-slot="fieldset-legend"
    {...props}
  />
);

export { Fieldset, FieldsetLegend };
