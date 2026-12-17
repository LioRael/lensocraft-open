"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useDocsEditOptional } from "@/components/docs/docs-edit-context";
import { TableOfContents } from "@/components/docs/table-of-contents";
import type { TocItem } from "@/components/docs/toc-utils";
import { extractTocFromTiptapJson } from "@/components/docs/toc-utils";
import { fetchDocByTargetClient } from "@/features/resource/api.client";
import { cn } from "@/lib/utils";

import { useResource } from "./resource-provider";

const getDocPathFromPathname = (
  pathname: string,
  basePath: string
): string | null => {
  const docsPrefix = `${basePath}/docs/`;
  if (!pathname.startsWith(docsPrefix)) {
    return null;
  }

  let docPath = pathname.slice(docsPrefix.length);

  // Remove edit prefix if present
  if (docPath.startsWith("edit/")) {
    docPath = docPath.slice(5);
  } else if (docPath === "edit") {
    return null;
  }

  return docPath || null;
};

export const ResourceToc = () => {
  const pathname = usePathname();
  const { resource, basePath } = useResource();
  const docsEditContext = useDocsEditOptional();
  const [tocItems, setTocItems] = useState<TocItem[]>([]);

  const isDocsEditMode = pathname.includes("/docs/edit");
  const isManagementMode = pathname.includes("/manage");

  // In edit mode, use TOC from context (real-time updates from editor)
  const displayItems = isDocsEditMode
    ? (docsEditContext?.tocItems ?? [])
    : tocItems;

  useEffect(() => {
    if (isDocsEditMode || isManagementMode) {
      setTocItems([]);
      return;
    }

    const docPath = getDocPathFromPathname(pathname, basePath);

    const fetchToc = async () => {
      try {
        // Determine if it's a fixed doc or regular doc
        const isFixedDoc = docPath === null || docPath === "overview";
        const target = isFixedDoc
          ? { apiPath: "overview", fixedKind: "overview" }
          : { apiPath: docPath ?? "" };

        const docDetail = await fetchDocByTargetClient(resource.id, target);

        if (docDetail?.content) {
          const items = extractTocFromTiptapJson(docDetail.content);
          setTocItems(items);
        } else {
          setTocItems([]);
        }
      } catch {
        setTocItems([]);
      }
    };

    fetchToc();
  }, [pathname, basePath, resource.id, isDocsEditMode, isManagementMode]);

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
