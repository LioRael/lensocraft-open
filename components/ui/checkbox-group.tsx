"use client";

import { CheckboxGroup as CheckboxGroupPrimitive } from "@base-ui/react/checkbox-group";

import { cn } from "@/lib/utils";

const CheckboxGroup = ({
  className,
  ...props
}: CheckboxGroupPrimitive.Props) => (
  <CheckboxGroupPrimitive
    className={cn("flex flex-col items-start gap-3", className)}
    {...props}
  />
);

export { CheckboxGroup };
