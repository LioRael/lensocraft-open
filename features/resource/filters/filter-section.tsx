"use client";

import type { PropsWithChildren } from "react";

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/components/ui/accordion";

type FilterSectionProps = PropsWithChildren<{
  id: string;
  title: string;
  defaultOpen?: boolean;
}>;

const FilterSection = ({
  id,
  title,
  defaultOpen = true,
  children,
}: FilterSectionProps) => (
  <div className="grid-border-color border-b">
    <Accordion defaultValue={defaultOpen ? [id] : []} multiple>
      <AccordionItem className="border-0" value={id}>
        <AccordionTrigger className="px-6 font-semibold text-base">
          {title}
        </AccordionTrigger>
        <AccordionPanel className="px-4 pb-4">{children}</AccordionPanel>
      </AccordionItem>
    </Accordion>
  </div>
);

export { FilterSection };
