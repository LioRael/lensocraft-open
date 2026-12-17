"use client";

import type { PropsWithChildren } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";

const FilterSidebar = ({ children }: PropsWithChildren) => (
  <div className="h-full">
    <div className="sticky top-(--header-height) z-30 hidden h-[calc(100svh-var(--header-height))] w-(--sidebar-width) flex-col bg-transparent text-sidebar-foreground lg:flex">
      <ScrollArea className="grid-border-color flex h-full flex-col overflow-y-auto border-r pb-8">
        {children}
      </ScrollArea>
    </div>
  </div>
);

export { FilterSidebar };
