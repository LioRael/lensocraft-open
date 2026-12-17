"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";

import { DocsEditProvider } from "@/components/docs/docs-edit-context";
import type { DocTreeItem } from "@/components/docs/docs-sidebar";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { getDocPathWithDefault } from "@/components/docs/docs-utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetPopup, SheetTitle } from "@/components/ui/sheet";
import { SidebarProvider } from "@/components/ui/sidebar";

import { useResource } from "./resource-provider";
import { ResourceToc } from "./resource-toc";

interface ResourceLayoutShellProps {
  children: React.ReactNode;
  basePath: string;
  docTree: DocTreeItem[];
}

export const ResourceLayoutShell = ({
  children,
  basePath,
  docTree,
}: ResourceLayoutShellProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const t = useTranslations("docs.layout");
  const pathname = usePathname();
  const { resource } = useResource();

  const initialDocPath = getDocPathWithDefault(null);
  const isDocsEditMode = pathname.includes("/docs/edit");
  const isManagementMode = pathname.includes("/manage");
  const handleOpenSidebar = useCallback(() => setSidebarOpen(true), []);

  const sidebarContent = (
    <DocsSidebar
      basePath={basePath}
      isDocsEditMode={isDocsEditMode}
      isManagementMode={isManagementMode}
      resourceId={resource.id}
      showDocsEdit={resource.permissions?.can_edit_docs ?? false}
      showManagement={resource.permissions?.can_edit ?? false}
      tree={isManagementMode ? [] : docTree}
    />
  );

  return (
    <DocsEditProvider initialDoc={initialDocPath}>
      <SidebarProvider defaultOpen>
        <div className="relative w-full">
          {/* Mobile Sidebar Toggle */}
          <div className="sticky top-[calc(var(--header-height)+1px)] z-30 flex items-center gap-2 border-b bg-background/95 px-4 py-2 backdrop-blur-sm lg:hidden">
            <Button onClick={handleOpenSidebar} size="icon-sm" variant="ghost">
              <Menu className="size-4" />
              <span className="sr-only">Open sidebar</span>
            </Button>
            <span className="font-medium text-sm">{t("mobileTitle")}</span>
          </div>

          {/* Mobile Sidebar Sheet */}
          <Sheet onOpenChange={setSidebarOpen} open={sidebarOpen}>
            <SheetPopup className="w-80 p-0" side="left">
              <SheetTitle className="sr-only">{t("navigation")}</SheetTitle>
              <SidebarProvider defaultOpen>{sidebarContent}</SidebarProvider>
            </SheetPopup>
          </Sheet>

          {/* Main Layout */}
          <div className="grid-border-color container flex border-x">
            {/* Left Sidebar - Desktop */}
            <aside className="sticky top-[calc(var(--header-height)+1px)] hidden h-[calc(100vh-var(--header-height)-1px)] w-64 shrink-0 lg:block">
              {sidebarContent}
            </aside>

            {/* Main Content Area */}
            <main className="min-w-0 flex-1 py-8 lg:px-8 xl:px-12">
              {children}
            </main>

            {/* Right TOC Sidebar - Desktop */}
            <ResourceToc />
          </div>
        </div>
      </SidebarProvider>
    </DocsEditProvider>
  );
};
