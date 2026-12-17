import type { Route } from "next";

import type {
  DocDetailResponse,
  DocFolderTreeNode,
  DocTreeDocument,
  Permission,
} from "@/features/resource/types";

import type { DocTreeItem } from "./docs-sidebar";
import type { TocItem } from "./toc-utils";
import { extractTocFromTiptapJson } from "./toc-utils";

/* ---------------------------------------------------------------------------
 * Constants
 * --------------------------------------------------------------------------*/

/**
 * Fixed Section - Whitelist of allowed document slugs
 * Only documents with these slugs will be rendered in the Fixed Section.
 */
export const FIXED_SECTION_WHITELIST = ["overview", "versions"] as const;

export type FixedSectionSlug = (typeof FIXED_SECTION_WHITELIST)[number];

/**
 * Route segment constants
 */
export const ROUTE_SEGMENTS = {
  DOCS: "docs",
  EDIT: "edit",
  FIXED: "fixed",
  MANAGE: "manage",
} as const;

/* ---------------------------------------------------------------------------
 * Route Parsing
 * --------------------------------------------------------------------------*/

/**
 * Parsed route information from URL slug
 */
export interface RouteInfo {
  owner: string;
  resourceSlug: string;
  basePath: string;
  isManagementMode: boolean;
  isDocsEditMode: boolean;
  docPath: string | null;
}

/**
 * Parse slug array into structured route info
 *
 * @example
 * parseSlug(["owner", "resource"]) // basePath: /owner/resource
 * parseSlug(["owner", "resource", "manage"]) // isManagementMode: true
 * parseSlug(["owner", "resource", "docs", "edit"]) // isDocsEditMode: true
 * parseSlug(["owner", "resource", "docs", "getting-started"]) // docPath: "getting-started"
 */
export const parseSlug = (slug: string[]): RouteInfo | null => {
  if (slug.length < 2) {
    return null;
  }

  const [owner, resourceSlug, ...rest] = slug;
  const basePath = `/${owner}/${resourceSlug}`;

  const isManagementMode = rest[0] === ROUTE_SEGMENTS.MANAGE;
  const isDocsEditMode =
    rest[0] === ROUTE_SEGMENTS.DOCS && rest[1] === ROUTE_SEGMENTS.EDIT;

  let docPath: string | null = null;
  if (rest[0] === ROUTE_SEGMENTS.DOCS && rest[1] !== ROUTE_SEGMENTS.EDIT) {
    docPath = rest.slice(1).join("/") || null;
  }

  return {
    basePath,
    docPath,
    isDocsEditMode,
    isManagementMode,
    owner,
    resourceSlug,
  };
};

/* ---------------------------------------------------------------------------
 * Fixed Section Utilities
 * --------------------------------------------------------------------------*/

/**
 * Check if a slug is a fixed section document
 */
export const isFixedSectionDoc = (slug: string): boolean =>
  FIXED_SECTION_WHITELIST.includes(slug as FixedSectionSlug);

/**
 * Extract fixed doc kind from a doc path (e.g., "fixed/overview" -> "overview")
 */
export const getFixedKindFromDocPath = (docPath: string): string | null => {
  if (!docPath) {
    return null;
  }
  if (docPath.startsWith(`${ROUTE_SEGMENTS.FIXED}/`)) {
    return docPath.slice(`${ROUTE_SEGMENTS.FIXED}/`.length);
  }
  if (isFixedSectionDoc(docPath)) {
    return docPath;
  }
  return null;
};

/**
 * Get the API path for fetching document content
 * Returns "overview" as default when no path is provided
 */
export const getDocApiPath = (docPath: string | null): string => {
  if (!docPath) {
    return "overview";
  }
  if (docPath.startsWith(`${ROUTE_SEGMENTS.FIXED}/`)) {
    return docPath.slice(`${ROUTE_SEGMENTS.FIXED}/`.length);
  }
  return docPath;
};

/**
 * Get a doc path with default selection for edit mode
 * Returns "fixed/overview" when no path is provided
 */
export const getDocPathWithDefault = (docPath: string | null): string =>
  docPath ?? `${ROUTE_SEGMENTS.FIXED}/overview`;

export interface ResolvedDocTarget {
  apiPath: string;
  fixedKind?: string;
}

/**
 * Resolve a selected doc path to API target info
 */
export const resolveDocTarget = (docPath: string | null): ResolvedDocTarget => {
  const apiPath = getDocApiPath(docPath);
  const fixedKind = docPath ? getFixedKindFromDocPath(docPath) : "overview";
  if (fixedKind) {
    return { apiPath: fixedKind, fixedKind };
  }
  return { apiPath };
};

/**
 * Build the API path for fixed section documents in edit mode
 */
export const buildFixedSectionApiPath = (slug: string): string =>
  `${ROUTE_SEGMENTS.FIXED}/${slug}`;

/* ---------------------------------------------------------------------------
 * Doc Tree Transformation
 * --------------------------------------------------------------------------*/

/**
 * Transform a single API doc tree item to component format
 */
const transformDocTreeDocument = (
  doc: DocTreeDocument,
  basePath: string,
  pathPrefix: string,
  parentFolderId: string | null
): DocTreeItem => {
  const path = pathPrefix ? `${pathPrefix}${doc.slug}` : doc.slug;
  return {
    folderId: parentFolderId,
    href: `${basePath}/docs/${path}` as Route,
    id: doc.id,
    isFolder: false,
    parentFolderId,
    slug: doc.slug,
    title: doc.title,
  };
};

const transformFolderNode = (
  node: DocFolderTreeNode,
  basePath: string,
  pathPrefix: string,
  parentFolderId: string | null
): DocTreeItem => {
  const currentPath = pathPrefix ? `${pathPrefix}${node.slug}` : node.slug;
  const nextPrefix = currentPath ? `${currentPath}/` : "";

  const combinedChildren = [
    ...node.children.map((child) => ({
      position: child.position,
      type: "folder" as const,
      value: child,
    })),
    ...node.documents.map((doc) => ({
      position: doc.position,
      type: "document" as const,
      value: doc,
    })),
  ].toSorted((a, b) => a.position - b.position);

  const children: DocTreeItem[] = combinedChildren.map((item) =>
    item.type === "folder"
      ? transformFolderNode(item.value, basePath, nextPrefix, node.id)
      : transformDocTreeDocument(item.value, basePath, nextPrefix, node.id)
  );

  return {
    children,
    folderId: node.id,
    id: node.id,
    isFolder: true,
    parentFolderId,
    slug: node.slug,
    title: node.title,
  };
};

/**
 * Transform API doc tree response (folders + root documents) to component format
 */
export const transformDocTree = (
  folders: DocFolderTreeNode[],
  rootDocuments: DocTreeDocument[],
  basePath: string
): DocTreeItem[] => {
  const combinedRoot = [
    ...folders.map((folder) => ({
      position: folder.position,
      type: "folder" as const,
      value: folder,
    })),
    ...rootDocuments.map((doc) => ({
      position: doc.position,
      type: "document" as const,
      value: doc,
    })),
  ].toSorted((a, b) => a.position - b.position);

  return combinedRoot.map((item) =>
    item.type === "folder"
      ? transformFolderNode(item.value, basePath, "", null)
      : transformDocTreeDocument(item.value, basePath, "", null)
  );
};

/* ---------------------------------------------------------------------------
 * Table of Contents
 * --------------------------------------------------------------------------*/

/**
 * Extract table of contents items from document detail
 * Prioritizes Tiptap JSON content format
 */
export const extractTocFromDoc = (
  docDetail: DocDetailResponse | null
): TocItem[] => {
  if (docDetail?.content) {
    return extractTocFromTiptapJson(docDetail.content);
  }
  return [];
};

/* ---------------------------------------------------------------------------
 * Permission Utilities
 * --------------------------------------------------------------------------*/

/**
 * Check if user has any management permission
 * Used to show/hide management UI elements
 */
export const hasAnyManagementPermission = (
  permissions: Permission | null
): boolean => {
  if (!permissions) {
    return false;
  }
  return (
    permissions.can_edit ||
    permissions.can_delete ||
    permissions.can_publish ||
    permissions.can_transfer ||
    permissions.can_create_docs ||
    permissions.can_edit_docs ||
    permissions.can_delete_docs
  );
};

/**
 * Check if user has any docs editing permission
 * (docs.create, docs.delete, docs.update)
 */
export const hasDocsEditPermission = (
  permissions: Permission | null
): boolean => {
  if (!permissions) {
    return false;
  }
  return (
    permissions.can_create_docs ||
    permissions.can_edit_docs ||
    permissions.can_delete_docs
  );
};
