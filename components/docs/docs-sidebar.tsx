"use client";

import { ContextMenu } from "@base-ui/react/context-menu";
import {
  ArrowLeft,
  ChevronRight,
  FilePen,
  FilePlus,
  FileText,
  Folder,
  FolderPlus,
  GitBranch,
  Home,
  ImageIcon,
  LinkIcon,
  PenLine,
  Settings,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldControl,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { toastManager } from "@/components/ui/toast";
import {
  useDeleteDoc,
  useDeleteFolder,
  useUpdateDoc,
  useUpdateFolder,
} from "@/features/resource/queries";
import { cn } from "@/lib/utils";

import { CreateDocDialog } from "./create-doc-dialog";
import { CreateFolderDialog } from "./create-folder-dialog";
import { useDocsEdit } from "./docs-edit-context";
import { resolveDocTarget } from "./docs-utils";
import type { FixedSectionSlug } from "./docs-utils";

/* ---------------------------------------------------------------------------
 * Constants
 * --------------------------------------------------------------------------*/

/** Regex to extract doc path from href (e.g., "/owner/resource/docs/path" -> "path") */
const DOC_PATH_REGEX = /\/docs\/(.+)$/;

/** Extract doc path from href using the regex */
const extractDocPath = (href: string): string | null => {
  const match = href.match(DOC_PATH_REGEX);
  return match ? match[1] : null;
};

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

export interface DocTreeItem {
  id?: string;
  slug?: string;
  folderId?: string | null;
  parentFolderId?: string | null;
  title: string;
  isFolder?: boolean;
  href?: Route;
  icon?: React.ReactNode;
  children?: DocTreeItem[];
}

export interface DocsSidebarProps {
  tree?: DocTreeItem[];
  basePath?: string;
  /** Resource ID for creating docs/folders */
  resourceId?: string;
  /** Whether to show the management section */
  showManagement?: boolean;
  /** Whether to show the docs edit section */
  showDocsEdit?: boolean;
  /** Whether currently in management mode */
  isManagementMode?: boolean;
  /** Whether currently in docs edit mode */
  isDocsEditMode?: boolean;
}

interface RenamePayload {
  type: "doc" | "folder";
  docPath?: string;
  folderId?: string;
  title: string;
  slug?: string;
}

interface DeletePayload {
  type: "doc" | "folder";
  docPath?: string;
  folderId?: string;
  title?: string;
}

/* ---------------------------------------------------------------------------
 * Fixed Section - Whitelist of allowed document slugs
 * Only documents with these slugs will be rendered in the Fixed Section.
 * This prevents users from adding arbitrary documents to this section.
 * --------------------------------------------------------------------------*/

interface FixedSectionItem {
  slug: FixedSectionSlug;
  titleKey: string;
  icon: React.ReactNode;
}

const FIXED_SECTION_ITEMS: FixedSectionItem[] = [
  {
    icon: <Home className="size-4" />,
    slug: "overview",
    titleKey: "overview",
  },
  {
    icon: <GitBranch className="size-4" />,
    slug: "versions",
    titleKey: "versions",
  },
];

/* ---------------------------------------------------------------------------
 * Management Navigation Items
 * --------------------------------------------------------------------------*/

interface ManagementNavItem {
  titleKey:
    | "general"
    | "description"
    | "links"
    | "tags"
    | "versions"
    | "members"
    | "gallery";
  hrefSuffix: string;
  icon: React.ReactNode;
}

const MANAGEMENT_NAV_ITEMS: ManagementNavItem[] = [
  {
    hrefSuffix: "",
    icon: <Settings className="size-4" />,
    titleKey: "general",
  },
  {
    hrefSuffix: "/links",
    icon: <LinkIcon className="size-4" />,
    titleKey: "links",
  },
  {
    hrefSuffix: "/tags",
    icon: <Tag className="size-4" />,
    titleKey: "tags",
  },
  {
    hrefSuffix: "/versions",
    icon: <GitBranch className="size-4" />,
    titleKey: "versions",
  },
  {
    hrefSuffix: "/gallery",
    icon: <ImageIcon className="size-4" />,
    titleKey: "gallery",
  },
  {
    hrefSuffix: "/members",
    icon: <Users className="size-4" />,
    titleKey: "members",
  },
];

/* ---------------------------------------------------------------------------
 * Helper Functions
 * --------------------------------------------------------------------------*/

const checkIfChildActive = (items: DocTreeItem[], pathname: string): boolean =>
  items.some(
    (child) =>
      child.href === pathname ||
      (child.children && checkIfChildActive(child.children, pathname))
  );

/**
 * Check if any child item is active in edit mode
 * Compares selectedDoc against the doc path extracted from href
 */
const checkIfChildActiveInEditMode = (
  items: DocTreeItem[],
  selectedDoc: string | null
): boolean => {
  if (!selectedDoc) {
    return false;
  }
  return items.some((child) => {
    if (child.href) {
      const docPath = extractDocPath(child.href);
      if (docPath === selectedDoc) {
        return true;
      }
    }
    return (
      child.children &&
      checkIfChildActiveInEditMode(child.children, selectedDoc)
    );
  });
};

/* ---------------------------------------------------------------------------
 * TopLevelCollapsibleNode Component
 * --------------------------------------------------------------------------*/

interface TopLevelCollapsibleNodeProps {
  item: DocTreeItem;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const TopLevelCollapsibleNode = ({
  item,
  isOpen,
  onOpenChange,
}: TopLevelCollapsibleNodeProps) => (
  <Collapsible
    className="group/collapsible"
    onOpenChange={onOpenChange}
    open={isOpen}
  >
    <SidebarMenuItem>
      <CollapsibleTrigger className="w-full" render={<SidebarMenuButton />}>
        {item.icon ?? <FileText className="size-4" />}
        <span className="flex-1 text-left">{item.title}</span>
        <ChevronRight
          className={cn(
            "size-4 transition-transform duration-200",
            isOpen ? "rotate-90" : ""
          )}
        />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <SidebarMenuSub>
          {item.children?.map((child) => (
            // oxlint-disable-next-line eslint/no-use-before-define
            <DocTreeNode item={child} key={child.title} level={1} />
          ))}
        </SidebarMenuSub>
      </CollapsiblePanel>
    </SidebarMenuItem>
  </Collapsible>
);

/* ---------------------------------------------------------------------------
 * TopLevelLinkNode Component
 * --------------------------------------------------------------------------*/

interface TopLevelLinkNodeProps {
  item: DocTreeItem;
  isActive: boolean;
}

const TopLevelLinkNode = ({ item, isActive }: TopLevelLinkNodeProps) => {
  const renderLink = item.href ? <Link href={item.href} /> : undefined;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        render={renderLink}
        tooltip={item.title}
      >
        {item.icon ?? <FileText className="size-4" />}
        <span>{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

/* ---------------------------------------------------------------------------
 * NestedCollapsibleNode Component
 * --------------------------------------------------------------------------*/

interface NestedCollapsibleNodeProps {
  item: DocTreeItem;
  level: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const NestedCollapsibleNode = ({
  item,
  level,
  isOpen,
  onOpenChange,
}: NestedCollapsibleNodeProps) => (
  <Collapsible
    className="group/collapsible"
    onOpenChange={onOpenChange}
    open={isOpen}
  >
    <SidebarMenuSubItem>
      <CollapsibleTrigger className="w-full">
        <SidebarMenuSubButton>
          <span className="flex-1 text-left">{item.title}</span>
          <ChevronRight
            className={cn(
              "size-3 transition-transform duration-200",
              isOpen ? "rotate-90" : ""
            )}
          />
        </SidebarMenuSubButton>
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <SidebarMenuSub>
          {item.children?.map((child) => (
            // oxlint-disable-next-line eslint/no-use-before-define
            <DocTreeNode item={child} key={child.title} level={level + 1} />
          ))}
        </SidebarMenuSub>
      </CollapsiblePanel>
    </SidebarMenuSubItem>
  </Collapsible>
);

/* ---------------------------------------------------------------------------
 * NestedLinkNode Component
 * --------------------------------------------------------------------------*/

interface NestedLinkNodeProps {
  item: DocTreeItem;
  isActive: boolean;
}

const NestedLinkNode = ({ item, isActive }: NestedLinkNodeProps) => {
  const renderLink = item.href ? <Link href={item.href} /> : undefined;

  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton isActive={isActive} render={renderLink}>
        <span>{item.title}</span>
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  );
};

/* ---------------------------------------------------------------------------
 * DocTreeNode Component
 * --------------------------------------------------------------------------*/

interface DocTreeNodeProps {
  item: DocTreeItem;
  level?: number;
}

const resolveTreeIcon = (item: DocTreeItem): React.ReactNode =>
  item.icon ??
  (item.isFolder ? (
    <Folder className="size-4" />
  ) : (
    <FileText className="size-4" />
  ));

const hasTreeChildren = (item: DocTreeItem): boolean =>
  item.isFolder || Boolean(item.children && item.children.length > 0);

const useDocTreeNodeState = (item: DocTreeItem, level: number) => {
  const pathname = usePathname();
  const isTopLevel = level === 0;
  const hasChildren = hasTreeChildren(item);
  const isActive = item.href ? pathname === item.href : false;
  const resolvedItem = { ...item, icon: resolveTreeIcon(item) };

  const [isOpen, setIsOpen] = useState(() => {
    if (!(hasChildren && item.children)) {
      return false;
    }
    return checkIfChildActive(item.children, pathname);
  });

  return { hasChildren, isActive, isOpen, isTopLevel, resolvedItem, setIsOpen };
};

const DocTreeNode = ({ item, level = 0 }: DocTreeNodeProps) => {
  const { hasChildren, isActive, isOpen, isTopLevel, resolvedItem, setIsOpen } =
    useDocTreeNodeState(item, level);

  if (hasChildren) {
    if (isTopLevel) {
      return (
        <TopLevelCollapsibleNode
          isOpen={isOpen}
          item={resolvedItem}
          onOpenChange={setIsOpen}
        />
      );
    }
    return (
      <NestedCollapsibleNode
        isOpen={isOpen}
        item={resolvedItem}
        level={level}
        onOpenChange={setIsOpen}
      />
    );
  }

  if (isTopLevel) {
    return <TopLevelLinkNode isActive={isActive} item={resolvedItem} />;
  }

  return <NestedLinkNode isActive={isActive} item={resolvedItem} />;
};

/* ---------------------------------------------------------------------------
 * Context Menu for Doc Tree Items (Edit Mode)
 * --------------------------------------------------------------------------*/

interface DocTreeContextMenuProps {
  children: React.ReactNode;
  isFolder: boolean;
  resourceId?: string;
  parentFolderId?: string | null;
  folderId?: string;
  docPath?: string;
  title?: string;
  slug?: string;
  onTreeChange?: () => void;
  onRename?: (payload: RenamePayload) => void;
  onDelete?: (payload: DeletePayload) => void;
}

const useContextMenuDialogs = (resourceId?: string) => {
  const [folderDialogOpen, setFolderDialogOpen] = useState(false);
  const [docDialogOpen, setDocDialogOpen] = useState(false);

  const ensureResource = useCallback(
    (action: () => void) => {
      if (!resourceId) {
        toastManager.add({
          description: "缺少资源 ID，无法执行此操作。",
          title: "无法创建",
          type: "error",
        });
        return;
      }
      action();
    },
    [resourceId]
  );

  const openFolderDialog = useCallback(() => {
    setFolderDialogOpen(true);
  }, []);

  const openDocDialog = useCallback(() => {
    setDocDialogOpen(true);
  }, []);

  const handleNewFolder = useCallback(() => {
    ensureResource(openFolderDialog);
  }, [ensureResource, openFolderDialog]);

  const handleNewDoc = useCallback(() => {
    ensureResource(openDocDialog);
  }, [ensureResource, openDocDialog]);

  return {
    docDialogOpen,
    folderDialogOpen,
    handleNewDoc,
    handleNewFolder,
    setDocDialogOpen,
    setFolderDialogOpen,
  };
};

const DocTreeContextMenu = ({
  children,
  isFolder,
  resourceId,
  parentFolderId = null,
  folderId,
  docPath,
  title,
  slug,
  onTreeChange,
  onRename,
  onDelete,
}: DocTreeContextMenuProps) => {
  const t = useTranslations("docs.sidebar.contextMenu");
  const {
    docDialogOpen,
    folderDialogOpen,
    handleNewDoc,
    handleNewFolder,
    setDocDialogOpen,
    setFolderDialogOpen,
  } = useContextMenuDialogs(resourceId);

  const handleRename = useCallback(() => {
    onRename?.({
      docPath,
      folderId,
      slug,
      title: title ?? "",
      type: isFolder ? "folder" : "doc",
    });
  }, [docPath, folderId, isFolder, onRename, slug, title]);

  const handleDelete = useCallback(() => {
    onDelete?.({
      docPath,
      folderId,
      title,
      type: isFolder ? "folder" : "doc",
    });
  }, [docPath, folderId, isFolder, onDelete, title]);

  const handleDialogSuccess = useCallback(() => {
    setFolderDialogOpen(false);
    setDocDialogOpen(false);
    onTreeChange?.();
  }, [onTreeChange, setFolderDialogOpen, setDocDialogOpen]);

  return (
    <>
      <ContextMenu.Root>
        <ContextMenu.Trigger className="contents">
          {children}
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner className="z-50">
            <ContextMenu.Popup className="min-w-48 origin-(--transform-origin) rounded-lg border bg-popover p-1 shadow-lg">
              {isFolder ? (
                <>
                  <ContextMenu.Item
                    className="flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                    onClick={handleNewFolder}
                  >
                    <FolderPlus className="size-4" />
                    {t("newFolder")}
                  </ContextMenu.Item>
                  <ContextMenu.Item
                    className="flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                    onClick={handleNewDoc}
                  >
                    <FilePlus className="size-4" />
                    {t("newDoc")}
                  </ContextMenu.Item>
                  <ContextMenu.Separator className="mx-2 my-1 h-px bg-border" />
                </>
              ) : null}
              <ContextMenu.Item
                className="flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                onClick={handleRename}
              >
                <PenLine className="size-4" />
                {t("rename")}
              </ContextMenu.Item>
              <ContextMenu.Item
                className="flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1 text-destructive-foreground text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                onClick={handleDelete}
              >
                <Trash2 className="size-4" />
                {t("delete")}
              </ContextMenu.Item>
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>

      {resourceId ? (
        <>
          <CreateFolderDialog
            hideTrigger
            onOpenChange={setFolderDialogOpen}
            onSuccessAction={handleDialogSuccess}
            open={folderDialogOpen}
            parentId={parentFolderId}
            resourceId={resourceId}
          />
          <CreateDocDialog
            hideTrigger
            onOpenChange={setDocDialogOpen}
            onSuccessAction={handleDialogSuccess}
            open={docDialogOpen}
            parentId={parentFolderId}
            resourceId={resourceId}
          />
        </>
      ) : null}
    </>
  );
};

/* ---------------------------------------------------------------------------
 * Editable Top Level Collapsible Node (Edit Mode)
 * --------------------------------------------------------------------------*/

interface EditableTopLevelCollapsibleNodeProps {
  item: DocTreeItem;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  resourceId?: string;
  onTreeChange?: () => void;
  onRename?: (payload: RenamePayload) => void;
  onDelete?: (payload: DeletePayload) => void;
}

const EditableTopLevelCollapsibleNode = ({
  item,
  isOpen,
  onOpenChange,
  resourceId,
  onTreeChange,
  onRename,
  onDelete,
}: EditableTopLevelCollapsibleNodeProps) => (
  <Collapsible
    className="group/collapsible"
    onOpenChange={onOpenChange}
    open={isOpen}
  >
    <SidebarMenuItem>
      <DocTreeContextMenu
        folderId={item.id}
        isFolder
        onDelete={onDelete}
        onRename={onRename}
        onTreeChange={onTreeChange}
        parentFolderId={item.folderId ?? null}
        resourceId={resourceId}
        slug={item.slug}
        title={item.title}
      >
        <CollapsibleTrigger className="w-full" render={<SidebarMenuButton />}>
          {item.icon ?? <FileText className="size-4" />}
          <span className="flex-1 text-left">{item.title}</span>
          <ChevronRight
            className={cn(
              "size-4 transition-transform duration-200",
              isOpen ? "rotate-90" : ""
            )}
          />
        </CollapsibleTrigger>
      </DocTreeContextMenu>
      <CollapsiblePanel>
        <SidebarMenuSub className="gap-0.5 py-0">
          {item.children?.map((child) => (
            // oxlint-disable-next-line eslint/no-use-before-define
            <EditableDocTreeNode
              item={child}
              key={child.title}
              level={1}
              onDelete={onDelete}
              onRename={onRename}
              onTreeChange={onTreeChange}
              resourceId={resourceId}
            />
          ))}
        </SidebarMenuSub>
      </CollapsiblePanel>
    </SidebarMenuItem>
  </Collapsible>
);

/* ---------------------------------------------------------------------------
 * Editable Top Level Link Node (Edit Mode)
 * --------------------------------------------------------------------------*/

interface EditableTopLevelLinkNodeProps {
  item: DocTreeItem;
  isActive: boolean;
  resourceId?: string;
  onTreeChange?: () => void;
  onRename?: (payload: RenamePayload) => void;
  onDelete?: (payload: DeletePayload) => void;
}

const EditableTopLevelLinkNode = ({
  item,
  isActive,
  resourceId,
  onTreeChange,
  onRename,
  onDelete,
}: EditableTopLevelLinkNodeProps) => {
  const { setSelectedDoc } = useDocsEdit();
  const docPath = item.href
    ? (extractDocPath(item.href) ?? undefined)
    : undefined;

  const handleClick = useCallback(() => {
    if (docPath) {
      setSelectedDoc(docPath);
    }
  }, [docPath, setSelectedDoc]);

  return (
    <SidebarMenuItem>
      <DocTreeContextMenu
        docPath={docPath}
        isFolder={false}
        onDelete={onDelete}
        onRename={onRename}
        onTreeChange={onTreeChange}
        parentFolderId={item.parentFolderId ?? null}
        resourceId={resourceId}
      >
        <SidebarMenuButton
          isActive={isActive}
          onClick={handleClick}
          tooltip={item.title}
        >
          {item.icon ?? <FileText className="size-4" />}
          <span>{item.title}</span>
        </SidebarMenuButton>
      </DocTreeContextMenu>
    </SidebarMenuItem>
  );
};

/* ---------------------------------------------------------------------------
 * Editable Nested Collapsible Node (Edit Mode)
 * --------------------------------------------------------------------------*/

interface EditableNestedCollapsibleNodeProps {
  item: DocTreeItem;
  level: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  resourceId?: string;
  onTreeChange?: () => void;
  onRename?: (payload: RenamePayload) => void;
  onDelete?: (payload: DeletePayload) => void;
}

const EditableNestedCollapsibleNode = ({
  item,
  level,
  isOpen,
  onOpenChange,
  resourceId,
  onTreeChange,
  onRename,
  onDelete,
}: EditableNestedCollapsibleNodeProps) => (
  <Collapsible
    className="group/collapsible"
    onOpenChange={onOpenChange}
    open={isOpen}
  >
    <SidebarMenuSubItem>
      <DocTreeContextMenu
        folderId={item.id}
        isFolder
        onDelete={onDelete}
        onRename={onRename}
        onTreeChange={onTreeChange}
        parentFolderId={item.folderId ?? null}
        resourceId={resourceId}
        slug={item.slug}
        title={item.title}
      >
        <CollapsibleTrigger className="w-full">
          <SidebarMenuSubButton>
            <span className="flex-1 text-left">{item.title}</span>
            <ChevronRight
              className={cn(
                "size-3 transition-transform duration-200",
                isOpen ? "rotate-90" : ""
              )}
            />
          </SidebarMenuSubButton>
        </CollapsibleTrigger>
      </DocTreeContextMenu>
      <CollapsiblePanel>
        <SidebarMenuSub className="gap-0.5 py-0">
          {item.children?.map((child) => (
            // oxlint-disable-next-line eslint/no-use-before-define
            <EditableDocTreeNode
              item={child}
              key={child.title}
              level={level + 1}
              onDelete={onDelete}
              onRename={onRename}
              onTreeChange={onTreeChange}
              resourceId={resourceId}
            />
          ))}
        </SidebarMenuSub>
      </CollapsiblePanel>
    </SidebarMenuSubItem>
  </Collapsible>
);

/* ---------------------------------------------------------------------------
 * Editable Nested Link Node (Edit Mode)
 * --------------------------------------------------------------------------*/

interface EditableNestedLinkNodeProps {
  item: DocTreeItem;
  isActive: boolean;
  resourceId?: string;
  onTreeChange?: () => void;
  onRename?: (payload: RenamePayload) => void;
  onDelete?: (payload: DeletePayload) => void;
}

const EditableNestedLinkNode = ({
  item,
  isActive,
  resourceId,
  onTreeChange,
  onRename,
  onDelete,
}: EditableNestedLinkNodeProps) => {
  const { setSelectedDoc } = useDocsEdit();
  const docPath = item.href
    ? (extractDocPath(item.href) ?? undefined)
    : undefined;

  const handleClick = useCallback(() => {
    if (docPath) {
      setSelectedDoc(docPath);
    }
  }, [docPath, setSelectedDoc]);

  return (
    <SidebarMenuSubItem>
      <DocTreeContextMenu
        docPath={docPath}
        isFolder={false}
        onDelete={onDelete}
        onRename={onRename}
        onTreeChange={onTreeChange}
        parentFolderId={item.parentFolderId ?? null}
        resourceId={resourceId}
      >
        <SidebarMenuSubButton isActive={isActive} onClick={handleClick}>
          <span>{item.title}</span>
        </SidebarMenuSubButton>
      </DocTreeContextMenu>
    </SidebarMenuSubItem>
  );
};

/* ---------------------------------------------------------------------------
 * Editable Doc Tree Node (Edit Mode)
 * --------------------------------------------------------------------------*/

interface EditableDocTreeNodeProps {
  item: DocTreeItem;
  level?: number;
  resourceId?: string;
  onTreeChange?: () => void;
  onRename?: (payload: RenamePayload) => void;
  onDelete?: (payload: DeletePayload) => void;
}

const useEditableDocTreeNodeState = (item: DocTreeItem, level: number) => {
  const { selectedDoc } = useDocsEdit();
  const isTopLevel = level === 0;
  const isActive = item.href
    ? extractDocPath(item.href) === selectedDoc
    : false;
  const hasChildren =
    item.isFolder || Boolean(item.children && item.children.length > 0);
  const resolvedIcon =
    item.icon ??
    (item.isFolder ? (
      <Folder className="size-4" />
    ) : (
      <FileText className="size-4" />
    ));
  const [isOpen, setIsOpen] = useState(() => {
    if (!(hasChildren && item.children)) {
      return false;
    }
    return checkIfChildActiveInEditMode(item.children, selectedDoc);
  });

  return {
    hasChildren,
    isActive,
    isOpen,
    isTopLevel,
    resolvedItem: { ...item, icon: resolvedIcon },
    setIsOpen,
  };
};

const EditableDocTreeNode = ({
  item,
  level = 0,
  resourceId,
  onTreeChange,
  onRename,
  onDelete,
}: EditableDocTreeNodeProps) => {
  const { hasChildren, isActive, isOpen, isTopLevel, resolvedItem, setIsOpen } =
    useEditableDocTreeNodeState(item, level);

  if (hasChildren) {
    if (isTopLevel) {
      return (
        <EditableTopLevelCollapsibleNode
          isOpen={isOpen}
          item={resolvedItem}
          onDelete={onDelete}
          onOpenChange={setIsOpen}
          onRename={onRename}
          onTreeChange={onTreeChange}
          resourceId={resourceId}
        />
      );
    }
    return (
      <EditableNestedCollapsibleNode
        isOpen={isOpen}
        item={resolvedItem}
        level={level}
        onDelete={onDelete}
        onOpenChange={setIsOpen}
        onRename={onRename}
        onTreeChange={onTreeChange}
        resourceId={resourceId}
      />
    );
  }

  if (isTopLevel) {
    return (
      <EditableTopLevelLinkNode
        isActive={isActive}
        item={resolvedItem}
        onDelete={onDelete}
        onRename={onRename}
        onTreeChange={onTreeChange}
        resourceId={resourceId}
      />
    );
  }

  return (
    <EditableNestedLinkNode
      isActive={isActive}
      item={resolvedItem}
      onDelete={onDelete}
      onRename={onRename}
      onTreeChange={onTreeChange}
      resourceId={resourceId}
    />
  );
};

/* ---------------------------------------------------------------------------
 * FixedSectionNode Component
 * --------------------------------------------------------------------------*/

interface FixedSectionNodeProps {
  item: FixedSectionItem;
  title: string;
  basePath: string;
}

const FixedSectionNode = ({ item, title, basePath }: FixedSectionNodeProps) => {
  const pathname = usePathname();
  // overview uses the base path, versions uses /versions, other fixed section docs use /basePath/docs/fixed/slug
  let href: Route;
  if (item.slug === "overview") {
    href = basePath as Route;
  } else if (item.slug === "versions") {
    href = `${basePath}/versions` as Route;
  } else {
    href = `${basePath}/docs/fixed/${item.slug}` as Route;
  }
  const isActive = pathname === href;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        render={<Link href={href} />}
        tooltip={title}
      >
        {item.icon}
        <span>{title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

/* ---------------------------------------------------------------------------
 * EditableFixedSectionNode Component (for Docs Edit Mode)
 * --------------------------------------------------------------------------*/

interface EditableFixedSectionNodeProps {
  item: FixedSectionItem;
  title: string;
}

const EditableFixedSectionNode = ({
  item,
  title,
}: EditableFixedSectionNodeProps) => {
  const { selectedDoc, setSelectedDoc } = useDocsEdit();
  const docPath = `fixed/${item.slug}`;
  const isActive = selectedDoc === docPath;

  const handleClick = useCallback(() => {
    setSelectedDoc(docPath);
  }, [docPath, setSelectedDoc]);

  // In edit mode, use "fixed/slug" format to identify fixed section documents
  // versions is not editable in docs edit mode, so we skip it
  if (item.slug === "versions") {
    return null;
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        onClick={handleClick}
        tooltip={title}
      >
        {item.icon}
        <span>{title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

/* ---------------------------------------------------------------------------
 * ManagementNavNode Component
 * --------------------------------------------------------------------------*/

interface ManagementNavNodeProps {
  item: ManagementNavItem;
  title: string;
  basePath: string;
}

const ManagementNavNode = ({
  item,
  title,
  basePath,
}: ManagementNavNodeProps) => {
  const pathname = usePathname();
  const href = `${basePath}/manage${item.hrefSuffix}` as Route;
  const isActive =
    item.hrefSuffix === "" ? pathname === href : pathname.startsWith(href);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        render={<Link href={href} />}
        tooltip={title}
      >
        {item.icon}
        <span>{title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

/* ---------------------------------------------------------------------------
 * Sidebar Mode Components
 * --------------------------------------------------------------------------*/

const BackButton = ({
  basePath,
  label,
}: {
  basePath: string;
  label: string;
}) => (
  <SidebarGroup>
    <SidebarGroupContent>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            render={<Link href={basePath as Route} />}
            tooltip={label}
          >
            <ArrowLeft className="size-4" />
            <span>{label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
);

const ManagementModeContent = ({
  basePath,
  t,
}: {
  basePath: string;
  t: (key: string) => string;
}) => (
  <>
    <BackButton basePath={basePath} label={t("back")} />
    <SidebarSeparator />
    <SidebarGroup>
      <SidebarGroupLabel>{t("managementNav.title")}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {MANAGEMENT_NAV_ITEMS.map((item) => (
            <ManagementNavNode
              basePath={basePath}
              item={item}
              key={item.titleKey}
              title={t(`managementNav.${item.titleKey}`)}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  </>
);

const useDocsEditDialogs = (resourceId?: string) => {
  const router = useRouter();
  const tDialog = useTranslations("docs.sidebar.docsEditNav");
  const updateDoc = useUpdateDoc(resourceId ?? "");
  const deleteDoc = useDeleteDoc(resourceId ?? "");
  const updateFolder = useUpdateFolder();
  const deleteFolder = useDeleteFolder();
  const { setSelectedDoc } = useDocsEdit();

  const [renameTarget, setRenameTarget] = useState<RenamePayload | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [renameSlug, setRenameSlug] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DeletePayload | null>(null);

  const handleFolderCreated = useCallback(() => {
    router.refresh();
  }, [router]);

  const openRenameDialog = useCallback((payload: RenamePayload) => {
    setRenameTarget(payload);
    setRenameTitle(payload.title ?? "");
    setRenameSlug(payload.slug ?? "");
  }, []);

  const openDeleteDialog = useCallback((payload: DeletePayload) => {
    setDeleteTarget(payload);
  }, []);

  const closeRenameDialog = useCallback(() => {
    setRenameTarget(null);
    setRenameTitle("");
    setRenameSlug("");
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setDeleteTarget(null);
  }, []);

  const handleRenameDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        closeRenameDialog();
      }
    },
    [closeRenameDialog]
  );

  const handleDeleteDialogOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        closeDeleteDialog();
      }
    },
    [closeDeleteDialog]
  );

  // oxlint-disable-next-line eslint/max-statements
  const handleRenameSubmit = useCallback(async () => {
    if (!renameTarget) {
      return;
    }
    const title = renameTitle.trim();
    const slug = renameSlug.trim();

    try {
      if (renameTarget.type === "doc") {
        if (!(renameTarget.docPath && resourceId)) {
          throw new Error("Missing doc path or resource id");
        }
        const target = resolveDocTarget(renameTarget.docPath);
        await updateDoc.mutateAsync({
          path: target.apiPath,
          payload: {
            slug: slug || undefined,
            title: title || undefined,
          },
        });
        setSelectedDoc(null);
      } else if (renameTarget.type === "folder" && renameTarget.folderId) {
        await updateFolder.mutateAsync({
          folderId: renameTarget.folderId,
          payload: {
            slug: slug || undefined,
            title: title || undefined,
          },
        });
      } else {
        throw new Error("Invalid rename target");
      }
      toastManager.add({
        description: tDialog("renameSuccessDesc", {
          defaultMessage: "名称已更新",
        }),
        title: tDialog("renameSuccessTitle", { defaultMessage: "已更新" }),
        type: "success",
      });
      closeRenameDialog();
      router.refresh();
    } catch {
      toastManager.add({
        description: tDialog("renameErrorDesc", {
          defaultMessage: "请稍后重试",
        }),
        title: tDialog("renameErrorTitle", { defaultMessage: "更新失败" }),
        type: "error",
      });
    }
  }, [
    renameTarget,
    renameTitle,
    renameSlug,
    resourceId,
    updateDoc,
    updateFolder,
    setSelectedDoc,
    tDialog,
    closeRenameDialog,
    router,
  ]);

  const executeDeleteTarget = useCallback(
    async (target: DeletePayload) => {
      if (target.type === "doc") {
        if (!(target.docPath && resourceId)) {
          throw new Error("Missing doc path or resource id");
        }
        const docTarget = resolveDocTarget(target.docPath);
        await deleteDoc.mutateAsync(docTarget.apiPath);
        setSelectedDoc(null);
        return;
      }
      if (target.type === "folder" && target.folderId) {
        await deleteFolder.mutateAsync({
          folderId: target.folderId,
          resourceId: resourceId ?? "",
        });
      }
    },
    [deleteDoc, deleteFolder, resourceId, setSelectedDoc]
  );
  const showDeleteSuccess = useCallback(() => {
    toastManager.add({
      description: tDialog("deleteSuccessDesc", {
        defaultMessage: "已成功删除",
      }),
      title: tDialog("deleteSuccessTitle", { defaultMessage: "已删除" }),
      type: "success",
    });
  }, [tDialog]);
  const showDeleteError = useCallback(() => {
    toastManager.add({
      description: tDialog("deleteErrorDesc", {
        defaultMessage: "请稍后重试",
      }),
      title: tDialog("deleteErrorTitle", { defaultMessage: "删除失败" }),
      type: "error",
    });
  }, [tDialog]);

  const handleDeleteSubmit = useCallback(async () => {
    if (!deleteTarget) {
      return;
    }
    try {
      await executeDeleteTarget(deleteTarget);
      showDeleteSuccess();
      closeDeleteDialog();
      router.refresh();
    } catch {
      showDeleteError();
    }
  }, [
    closeDeleteDialog,
    deleteTarget,
    executeDeleteTarget,
    router,
    showDeleteError,
    showDeleteSuccess,
  ]);

  return {
    deleteDoc,
    deleteFolder,
    deleteTarget,
    handleDeleteDialogOpenChange,
    handleDeleteSubmit,
    handleFolderCreated,
    handleRenameDialogOpenChange,
    handleRenameSubmit,
    openDeleteDialog,
    openRenameDialog,
    renameSlug,
    renameTarget,
    renameTitle,
    setRenameSlug,
    setRenameTitle,
    tDialog,
    updateDoc,
    updateFolder,
  };
};

const DocsEditModeContent = ({
  basePath,
  tree,
  resourceId,
  t,
}: {
  basePath: string;
  tree: DocTreeItem[];
  resourceId?: string;
  t: (key: string) => string;
}) => {
  const {
    deleteDoc,
    deleteFolder,
    deleteTarget,
    handleDeleteDialogOpenChange,
    handleDeleteSubmit,
    handleFolderCreated,
    handleRenameDialogOpenChange,
    handleRenameSubmit,
    openDeleteDialog,
    openRenameDialog,
    renameSlug,
    renameTarget,
    renameTitle,
    setRenameSlug,
    setRenameTitle,
    tDialog,
    updateDoc,
    updateFolder,
  } = useDocsEditDialogs(resourceId);

  return (
    <>
      <BackButton basePath={basePath} label={t("back")} />
      <SidebarSeparator />
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {FIXED_SECTION_ITEMS.map((item) => (
              <EditableFixedSectionNode
                item={item}
                key={item.slug}
                title={t(`fixedSection.${item.titleKey}`)}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
      <SidebarSeparator />
      <SidebarGroup>
        <div className="flex items-center justify-between pr-2">
          <SidebarGroupLabel>{t("documentation")}</SidebarGroupLabel>
          <div className="flex gap-0.5">
            {resourceId ? (
              <CreateFolderDialog
                onSuccessAction={handleFolderCreated}
                resourceId={resourceId}
              >
                <FolderPlus className="size-4" />
              </CreateFolderDialog>
            ) : (
              <button
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                disabled
                title={t("docsEditNav.newFolder")}
                type="button"
              >
                <FolderPlus className="size-4" />
              </button>
            )}
            {resourceId ? (
              <CreateDocDialog
                onSuccessAction={handleFolderCreated}
                resourceId={resourceId}
              >
                <FilePlus className="size-4" />
              </CreateDocDialog>
            ) : (
              <button
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                disabled
                title={t("docsEditNav.newDoc")}
                type="button"
              >
                <FilePlus className="size-4" />
              </button>
            )}
          </div>
        </div>
        <SidebarGroupContent>
          <SidebarMenu>
            {tree.map((item) => (
              <EditableDocTreeNode
                item={item}
                key={item.title}
                onDelete={openDeleteDialog}
                onRename={openRenameDialog}
                onTreeChange={handleFolderCreated}
                resourceId={resourceId}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      <Dialog
        onOpenChange={handleRenameDialogOpenChange}
        open={Boolean(renameTarget)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tDialog("renameDialog.title", { defaultMessage: "重命名" })}
            </DialogTitle>
          </DialogHeader>
          <DialogPanel>
            <div className="space-y-4">
              <Field name="renameTitle">
                <FieldLabel>
                  {tDialog("renameDialog.nameLabel", {
                    defaultMessage: "名称",
                  })}
                </FieldLabel>
                <FieldControl
                  onValueChange={setRenameTitle}
                  placeholder={tDialog("renameDialog.namePlaceholder", {
                    defaultMessage: "输入名称",
                  })}
                  render={<Input />}
                  value={renameTitle}
                />
                <FieldError match={renameTitle.trim().length === 0}>
                  {tDialog("renameDialog.nameRequired", {
                    defaultMessage: "名称不能为空",
                  })}
                </FieldError>
              </Field>
              <Field name="renameSlug">
                <FieldLabel>
                  {tDialog("renameDialog.slugLabel", {
                    defaultMessage: "URL 标识符",
                  })}
                </FieldLabel>
                <FieldControl
                  onValueChange={setRenameSlug}
                  placeholder={tDialog("renameDialog.slugPlaceholder", {
                    defaultMessage: "例如: getting-started",
                  })}
                  render={<Input />}
                  value={renameSlug}
                />
              </Field>
            </div>
          </DialogPanel>
          <DialogFooter variant="bare">
            <DialogClose render={<Button variant="outline" />}>
              {tDialog("renameDialog.cancel", { defaultMessage: "取消" })}
            </DialogClose>
            <Button
              disabled={
                renameTitle.trim().length === 0 ||
                updateDoc.isPending ||
                updateFolder.isPending
              }
              onClick={handleRenameSubmit}
            >
              {updateDoc.isPending || updateFolder.isPending
                ? tDialog("renameDialog.saving", {
                    defaultMessage: "保存中...",
                  })
                : tDialog("renameDialog.save", { defaultMessage: "保存" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={handleDeleteDialogOpenChange}
        open={Boolean(deleteTarget)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tDialog("deleteDialog.title", { defaultMessage: "确认删除" })}
            </DialogTitle>
            <DialogDescription>
              {tDialog("deleteDialog.description", {
                defaultMessage: "此操作不可撤销，确认删除？",
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel />
          <DialogFooter variant="bare">
            <DialogClose render={<Button variant="outline" />}>
              {tDialog("deleteDialog.cancel", { defaultMessage: "取消" })}
            </DialogClose>
            <Button
              disabled={deleteDoc.isPending || deleteFolder.isPending}
              onClick={handleDeleteSubmit}
              variant="destructive"
            >
              {deleteDoc.isPending || deleteFolder.isPending
                ? tDialog("deleteDialog.deleting", {
                    defaultMessage: "删除中...",
                  })
                : tDialog("deleteDialog.confirm", { defaultMessage: "删除" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

const NormalModeContent = ({
  basePath,
  tree,
  showManagement,
  showDocsEdit,
  t,
}: {
  basePath: string;
  tree: DocTreeItem[];
  showManagement: boolean;
  showDocsEdit: boolean;
  t: (key: string) => string;
}) => {
  const pathname = usePathname();
  const managementHref = `${basePath}/manage` as Route;
  const docsEditHref = `${basePath}/docs/edit` as Route;
  const isManagementActive = pathname.startsWith(managementHref);
  const isDocsEditActive = pathname.startsWith(docsEditHref);

  return (
    <>
      {showManagement || showDocsEdit ? (
        <>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {showManagement ? (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={isManagementActive}
                      render={<Link href={managementHref} />}
                      tooltip={t("management")}
                    >
                      <Settings className="size-4" />
                      <span>{t("management")}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ) : null}
                {showDocsEdit ? (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={isDocsEditActive}
                      render={<Link href={docsEditHref} />}
                      tooltip={t("docsEdit")}
                    >
                      <FilePen className="size-4" />
                      <span>{t("docsEdit")}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ) : null}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarSeparator />
        </>
      ) : null}

      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {FIXED_SECTION_ITEMS.map((item) => (
              <FixedSectionNode
                basePath={basePath}
                item={item}
                key={item.slug}
                title={t(`fixedSection.${item.titleKey}`)}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>

      {tree.length > 0 && (
        <>
          <SidebarSeparator />
          <SidebarGroup>
            <SidebarGroupLabel>{t("documentation")}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {tree.map((item) => (
                  <DocTreeNode item={item} key={item.title} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </>
      )}
    </>
  );
};

/* ---------------------------------------------------------------------------
 * DocsSidebar Component
 * --------------------------------------------------------------------------*/

export const DocsSidebar = ({
  tree = [],
  basePath = "",
  resourceId,
  showManagement = false,
  showDocsEdit = false,
  isManagementMode = false,
  isDocsEditMode = false,
}: DocsSidebarProps) => {
  const t = useTranslations("docs.sidebar");

  let content: React.ReactNode;
  if (isManagementMode) {
    content = <ManagementModeContent basePath={basePath} t={t} />;
  } else if (isDocsEditMode) {
    content = (
      <DocsEditModeContent
        basePath={basePath}
        resourceId={resourceId}
        t={t}
        tree={tree}
      />
    );
  } else {
    content = (
      <NormalModeContent
        basePath={basePath}
        showDocsEdit={showDocsEdit}
        showManagement={showManagement}
        t={t}
        tree={tree}
      />
    );
  }

  return (
    <Sidebar className="border-r-0" collapsible="none">
      <SidebarHeader className="px-4 py-4" />
      <SidebarContent>
        <ScrollArea className="flex-1">{content}</ScrollArea>
      </SidebarContent>
    </Sidebar>
  );
};
