"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetPopup, SheetTitle } from "@/components/ui/sheet";
import { SidebarProvider } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

import { DocsEditProvider, useDocsEditOptional } from "./docs-edit-context";
import { DocsSidebar } from "./docs-sidebar";
import type { DocTreeItem } from "./docs-sidebar";
import { TableOfContents } from "./table-of-contents";
import type { TocItem } from "./table-of-contents";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

export interface DocsLayoutProps {
  children: React.ReactNode;
  docTree?: DocTreeItem[];
  tocItems?: TocItem[];
  basePath?: string;
  className?: string;
  /** Resource ID for creating docs/folders */
  resourceId?: string;
  /** Whether to show the management section in sidebar */
  showManagement?: boolean;
  /** Whether to show the docs edit section in sidebar */
  showDocsEdit?: boolean;
  /** Whether currently in management mode */
  isManagementMode?: boolean;
  /** Whether currently in docs edit mode */
  isDocsEditMode?: boolean;
  /** Initial doc path for edit mode (e.g., "fixed/overview") */
  initialDocPath?: string | null;
}

/* ---------------------------------------------------------------------------
 * TOC Sidebar Component (uses context in edit mode)
 * --------------------------------------------------------------------------*/

interface TocSidebarProps {
  tocItems: TocItem[];
  isDocsEditMode: boolean;
}

const TocSidebar = ({ tocItems, isDocsEditMode }: TocSidebarProps) => {
  const docsEditContext = useDocsEditOptional();

  // In edit mode, use TOC from context (real-time updates from editor)
  const displayItems = isDocsEditMode
    ? (docsEditContext?.tocItems ?? [])
    : tocItems;

  const hasItems = displayItems.length > 0;

  return (
    <aside
      aria-hidden={!hasItems}
      className={cn(
        "sticky top-[calc(var(--header-height)+1px)] hidden h-[calc(100vh-var(--header-height)-1px)] w-56 shrink-0 py-8 xl:block",
        !hasItems && "invisible"
      )}
    >
      {hasItems ? <TableOfContents items={displayItems} /> : null}
    </aside>
  );
};

/* ---------------------------------------------------------------------------
 * DocsLayout Component
 * --------------------------------------------------------------------------*/

export const DocsLayout = ({
  children,
  docTree = [],
  tocItems = [],
  basePath = "",
  className,
  resourceId,
  showManagement = false,
  showDocsEdit = false,
  isManagementMode = false,
  isDocsEditMode = false,
  initialDocPath = null,
}: DocsLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const t = useTranslations("docs.layout");

  const openSidebar = useCallback(() => {
    setSidebarOpen(true);
  }, []);

  const layoutContent = (
    <SidebarProvider defaultOpen>
      <div className={cn("relative w-full", className)}>
        {/* Mobile Sidebar Toggle */}
        <div className="sticky top-[calc(var(--header-height)+1px)] z-30 flex items-center gap-2 border-b bg-background/95 px-4 py-2 backdrop-blur-sm lg:hidden">
          <Button onClick={openSidebar} size="icon-sm" variant="ghost">
            <Menu className="size-4" />
            <span className="sr-only">Open sidebar</span>
          </Button>
          <span className="font-medium text-sm">{t("mobileTitle")}</span>
        </div>

        {/* Mobile Sidebar Sheet */}
        <Sheet onOpenChange={setSidebarOpen} open={sidebarOpen}>
          <SheetPopup className="w-80 p-0" side="left">
            <SheetTitle className="sr-only">{t("navigation")}</SheetTitle>
            <SidebarProvider defaultOpen>
              <DocsSidebar
                basePath={basePath}
                isDocsEditMode={isDocsEditMode}
                isManagementMode={isManagementMode}
                resourceId={resourceId}
                showDocsEdit={showDocsEdit}
                showManagement={showManagement}
                tree={docTree}
              />
            </SidebarProvider>
          </SheetPopup>
        </Sheet>

        {/* Main Layout */}
        <div className="grid-border-color container flex border-x">
          {/* Left Sidebar - Desktop */}
          <aside className="sticky top-[calc(var(--header-height)+1px)] hidden h-[calc(100vh-var(--header-height)-1px)] w-64 shrink-0 lg:block">
            <DocsSidebar
              basePath={basePath}
              isDocsEditMode={isDocsEditMode}
              isManagementMode={isManagementMode}
              resourceId={resourceId}
              showDocsEdit={showDocsEdit}
              showManagement={showManagement}
              tree={docTree}
            />
          </aside>

          {/* Main Content Area */}
          <main className="min-w-0 flex-1 py-8 lg:px-8 xl:px-12">
            {children}
          </main>

          {/* Right TOC Sidebar - Desktop */}
          <TocSidebar isDocsEditMode={isDocsEditMode} tocItems={tocItems} />
        </div>
      </div>
    </SidebarProvider>
  );

  // Wrap with DocsEditProvider when in edit mode
  if (isDocsEditMode) {
    return (
      <DocsEditProvider initialDoc={initialDocPath}>
        {layoutContent}
      </DocsEditProvider>
    );
  }

  return layoutContent;
};
