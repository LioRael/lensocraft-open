import { HTTPError } from "ky";
import { headers } from "next/headers";

import {
  fetchDocByTarget,
  getResourceBySlugServer,
  getResourceDocsServer,
} from "@/features/resource/api";
import type {
  DocDetailResponse,
  Resource,
  ResourceQuery,
} from "@/features/resource/types";

import type { DocTreeItem } from "./docs-sidebar";
import { resolveDocTarget, transformDocTree } from "./docs-utils";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

export interface DocsPageData {
  resource: Resource;
  docTree: DocTreeItem[];
  docDetail: DocDetailResponse | null;
}

/* ---------------------------------------------------------------------------
 * Cookie Helper
 * --------------------------------------------------------------------------*/

const getRequestCookie = async (): Promise<string | null> => {
  const requestHeaders = await headers();
  return requestHeaders.get("cookie");
};

/* ---------------------------------------------------------------------------
 * Resource Fetching
 * --------------------------------------------------------------------------*/

/**
 * Fetch resource by owner handle and resource slug
 * Returns null if resource not found or slug is invalid
 */
export const fetchResource = async (
  owner: string,
  resourceSlug: string,
  query: ResourceQuery | undefined = {}
): Promise<Resource | null> => {
  const cookie = await getRequestCookie();

  try {
    return await getResourceBySlugServer(owner, resourceSlug, query, cookie);
  } catch {
    return null;
  }
};

/* ---------------------------------------------------------------------------
 * Doc Tree Fetching
 * --------------------------------------------------------------------------*/

/**
 * Fetch and transform document tree for a resource
 * Surfaces backend failures instead of silently hiding the document tree
 */
export const fetchDocTree = async (
  resourceId: string,
  basePath: string,
  includeDrafts = false
): Promise<DocTreeItem[]> => {
  const cookie = await getRequestCookie();

  const response = await getResourceDocsServer(
    resourceId,
    cookie,
    includeDrafts
  );
  return transformDocTree(response.folders, response.root_documents, basePath);
};

/* ---------------------------------------------------------------------------
 * Doc Content Fetching
 * --------------------------------------------------------------------------*/

/**
 * Fetch document content by path
 * Returns "fixed/overview" content when docPath is null
 * Returns null on error
 */
export const fetchDocContent = async (
  resourceId: string,
  docPath: string | null
): Promise<DocDetailResponse | null> => {
  const cookie = await getRequestCookie();
  const target = resolveDocTarget(docPath);

  try {
    return await fetchDocByTarget(resourceId, target, cookie);
  } catch (error) {
    if (error instanceof HTTPError && error.response.status === 404) {
      return null;
    }
    throw error;
  }
};

/* ---------------------------------------------------------------------------
 * Combined Data Fetching
 * --------------------------------------------------------------------------*/

interface FetchDocsPageDataParams {
  owner: string;
  resourceSlug: string;
  basePath: string;
  docPath: string | null;
  includeDrafts?: boolean;
}

/**
 * Fetch all docs page data in parallel
 * Returns null if resource not found
 */
export const fetchDocsPageData = async ({
  owner,
  resourceSlug,
  basePath,
  docPath,
  includeDrafts = false,
}: FetchDocsPageDataParams): Promise<DocsPageData | null> => {
  const resource = await fetchResource(owner, resourceSlug);

  if (!resource) {
    return null;
  }

  // Fetch doc tree and content in parallel
  const [docTree, docDetail] = await Promise.all([
    fetchDocTree(resource.id, basePath, includeDrafts),
    fetchDocContent(resource.id, docPath),
  ]);

  return {
    docDetail,
    docTree,
    resource,
  };
};
