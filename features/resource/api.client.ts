import type { ResolvedDocTarget } from "@/components/docs/docs-utils";
import { api } from "@/lib/ky";

import type { DocDetailResponse, FixedDocDetail } from "./types";

/**
 * Client-safe version of getDocByPath
 */
export const getDocByPath = (
  resourceId: string,
  path: string
): Promise<DocDetailResponse> =>
  api.get(`resources/${resourceId}/docs/${path}`).json<DocDetailResponse>();

/**
 * Client-safe version of getFixedDocByKind
 */
export const getFixedDocByKind = (
  resourceId: string,
  kind: string
): Promise<FixedDocDetail> =>
  api.get(`resources/${resourceId}/fixed-docs/${kind}`).json<FixedDocDetail>();

/**
 * Client-safe function to fetch a doc by target.
 * This version only uses client-safe API calls (no server-side cookie handling).
 */
export const fetchDocByTargetClient = (
  resourceId: string,
  target: ResolvedDocTarget
): Promise<DocDetailResponse | FixedDocDetail> => {
  if (target.fixedKind) {
    return getFixedDocByKind(resourceId, target.fixedKind);
  }
  return getDocByPath(resourceId, target.apiPath);
};
