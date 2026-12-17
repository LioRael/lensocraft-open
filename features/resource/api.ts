import type { ResolvedDocTarget } from "@/components/docs/docs-utils";
import { api, base } from "@/lib/ky";

import type {
  UploadedResourceFile,
  Category,
  CreateDocRequest,
  CreateFolderRequest,
  CreateResourceRequest,
  CreateResourceVersionRequest,
  DocDetailResponse,
  DocFolder,
  DocsOverviewResponse,
  ExploreParams,
  ExploreResponse,
  FixedDocDetail,
  Resource,
  ResourceQuery,
  ResourceSlugAvailabilityResponse,
  ResourceType,
  ResourceVersionResponse,
  ResourceVersionsResponse,
  UpdateDocRequest,
  UpdateFixedDocRequest,
  UpdateFolderRequest,
  UpdateResourceRequest,
} from "./types";

// Route implemented resource and documentation contracts to the opt-in Worker origin.
const resourceBase = process.env.NEXT_PUBLIC_RESOURCE_API_URL
  ? base.extend({ prefixUrl: process.env.NEXT_PUBLIC_RESOURCE_API_URL })
  : base;
const resourceApi = process.env.NEXT_PUBLIC_RESOURCE_API_URL
  ? api.extend({ prefixUrl: process.env.NEXT_PUBLIC_RESOURCE_API_URL })
  : api;

export const uploadResourceFile = (handle: string, slug: string, file: File) =>
  resourceApi
    .post(`resources/${handle}/${slug}/uploads`, {
      body: file,
      headers: {
        "Content-Type": "application/octet-stream",
        "X-File-Size": String(file.size),
        "X-Filename": encodeURIComponent(file.name),
      },
      retry: 0,
      timeout: 120_000,
    })
    .json<UploadedResourceFile>();

export const publishResource = (
  handle: string,
  slug: string
): Promise<Resource> =>
  resourceApi.post(`resources/${handle}/${slug}/publish`).json<Resource>();

export const checkResourceSlugAvailability = (
  ownerId: string,
  slug: string
): Promise<ResourceSlugAvailabilityResponse> =>
  resourceApi
    .get(`resources/check/${ownerId}/${slug}`)
    .json<ResourceSlugAvailabilityResponse>();

export const createResource = (
  payload: CreateResourceRequest
): Promise<Resource> =>
  resourceApi
    .post("resources", {
      json: payload,
    })
    .json<Resource>();

export const updateResource = (
  handle: string,
  resourceSlug: string,
  payload: UpdateResourceRequest
): Promise<Resource> =>
  resourceApi
    .patch(`resources/${handle}/${resourceSlug}`, {
      json: payload,
    })
    .json<Resource>();

export const updateResourceCategories = (
  handle: string,
  resourceSlug: string,
  categories: string[]
): Promise<Resource> =>
  resourceApi
    .patch(`resources/${handle}/${resourceSlug}/categories`, {
      json: { categories },
    })
    .json<Resource>();

export const updateResourceTags = (
  handle: string,
  resourceSlug: string,
  tags: string[]
): Promise<Resource> =>
  resourceApi
    .patch(`resources/${handle}/${resourceSlug}/tags`, {
      json: { tags },
    })
    .json<Resource>();

export const createResourceVersion = (
  handle: string,
  resourceSlug: string,
  payload: CreateResourceVersionRequest
): Promise<ResourceVersionResponse> =>
  resourceApi
    .post(`resources/${handle}/${resourceSlug}/versions`, {
      json: payload,
    })
    .json<ResourceVersionResponse>();

export const publishResourceVersion = (
  handle: string,
  resourceSlug: string,
  versionId: string
): Promise<ResourceVersionResponse> =>
  resourceApi
    .post(`resources/${handle}/${resourceSlug}/versions/${versionId}/publish`)
    .json<ResourceVersionResponse>();

export const getCategories = (
  resourceType?: ResourceType,
  gameId = "minecraft"
): Promise<Category[]> => {
  const searchParams = {
    game_id: gameId,
    ...(resourceType ? { resource_type: resourceType } : {}),
  };
  return resourceApi.get("categories", { searchParams }).json<Category[]>();
};

const setListParam = (
  searchParams: URLSearchParams,
  key: string,
  values?: string[]
) => {
  const normalized = values
    ?.map((value) => value.trim())
    .filter((value) => value.length > 0);
  if (normalized && normalized.length > 0) {
    searchParams.set(key, normalized.join(","));
  }
};

const setOptionalParam = (
  searchParams: URLSearchParams,
  key: string,
  value?: string
) => {
  if (value) {
    searchParams.set(key, value);
  }
};

const setOptionalNumericParam = (
  searchParams: URLSearchParams,
  key: string,
  value?: number
) => {
  if (value !== undefined) {
    searchParams.set(key, value.toString());
  }
};

const applyScalarParams = (
  searchParams: URLSearchParams,
  params: ExploreParams
) => {
  setOptionalParam(searchParams, "game_id", params.game_id);
  setOptionalParam(searchParams, "status", params.status);
  setOptionalParam(searchParams, "visibility", params.visibility);
  setOptionalParam(searchParams, "license", params.license);
  setOptionalParam(searchParams, "q", params.q);
  setOptionalParam(searchParams, "sort", params.sort);
  setOptionalParam(searchParams, "order", params.order);
  setOptionalNumericParam(searchParams, "limit", params.limit);
  setOptionalNumericParam(searchParams, "offset", params.offset);
};

const applyFilterListParams = (
  searchParams: URLSearchParams,
  params: ExploreParams
) => {
  setListParam(searchParams, "license_exclude", params.license_exclude);
  setListParam(searchParams, "categories", params.categories);
  setListParam(searchParams, "categories_exclude", params.categories_exclude);
  setListParam(searchParams, "tags", params.tags);
  setListParam(searchParams, "tags_exclude", params.tags_exclude);
  setListParam(searchParams, "loaders", params.loaders);
  setListParam(searchParams, "loaders_exclude", params.loaders_exclude);
  setListParam(searchParams, "server_types", params.server_types);
};

const applyExtraListParams = (
  searchParams: URLSearchParams,
  params: ExploreParams
) => {
  setListParam(
    searchParams,
    "server_types_exclude",
    params.server_types_exclude
  );
  setListParam(searchParams, "shader_loaders", params.shader_loaders);
  setListParam(
    searchParams,
    "shader_loaders_exclude",
    params.shader_loaders_exclude
  );
  setListParam(searchParams, "game_versions", params.game_versions);
  setListParam(
    searchParams,
    "game_versions_exclude",
    params.game_versions_exclude
  );
};

export const exploreResources = (
  params: ExploreParams
): Promise<ExploreResponse> => {
  const searchParams = new URLSearchParams();
  searchParams.set("type", params.type);
  applyScalarParams(searchParams, params);
  applyFilterListParams(searchParams, params);
  applyExtraListParams(searchParams, params);

  return resourceApi
    .get("resources/explore", { searchParams })
    .json<ExploreResponse>();
};

export const getResourceBySlug = (
  handle: string,
  resourceSlug: string
): Promise<Resource> =>
  resourceApi.get(`resources/${handle}/${resourceSlug}`).json<Resource>();

export const getResourceVersions = (
  handle: string,
  resourceSlug: string
): Promise<ResourceVersionsResponse> =>
  resourceApi
    .get(`resources/${handle}/${resourceSlug}/versions`)
    .json<ResourceVersionsResponse>();

export const getResourceVersion = (
  handle: string,
  resourceSlug: string,
  versionId: string
): Promise<ResourceVersionResponse> =>
  resourceApi
    .get(`resources/${handle}/${resourceSlug}/versions/${versionId}`)
    .json<ResourceVersionResponse>();

export const getResourceBySlugServer = (
  handle: string,
  resourceSlug: string,
  query: ResourceQuery,
  cookie?: string | null
): Promise<Resource> =>
  resourceBase
    .get(`resources/${handle}/${resourceSlug}`, {
      headers: cookie ? { Cookie: cookie } : undefined,
      searchParams: query as Record<
        string,
        string | number | boolean | undefined
      >,
    })
    .json<Resource>();

export const getResourceVersionsServer = (
  handle: string,
  resourceSlug: string,
  cookie?: string | null
): Promise<ResourceVersionsResponse | ResourceVersionResponse[]> =>
  resourceBase
    .get(`resources/${handle}/${resourceSlug}/versions`, {
      headers: cookie ? { Cookie: cookie } : undefined,
    })
    .json<ResourceVersionsResponse | ResourceVersionResponse[]>();

export const getResourceVersionServer = (
  handle: string,
  resourceSlug: string,
  versionId: string,
  cookie?: string | null
): Promise<ResourceVersionResponse> =>
  resourceBase
    .get(`resources/${handle}/${resourceSlug}/versions/${versionId}`, {
      headers: cookie ? { Cookie: cookie } : undefined,
    })
    .json<ResourceVersionResponse>();

export const getResourceDocs = (
  resourceId: string
): Promise<DocsOverviewResponse> =>
  resourceApi.get(`resources/${resourceId}/docs`).json<DocsOverviewResponse>();

export const getResourceDocsServer = (
  resourceId: string,
  cookie?: string | null,
  includeDrafts?: boolean
): Promise<DocsOverviewResponse> =>
  resourceBase
    .get(`resources/${resourceId}/docs`, {
      headers: cookie ? { Cookie: cookie } : undefined,
      searchParams: includeDrafts ? { include_drafts: true } : undefined,
    })
    .json<DocsOverviewResponse>();

export const getDocByPath = (
  resourceId: string,
  path: string
): Promise<DocDetailResponse> =>
  resourceApi
    .get(`resources/${resourceId}/docs/${path}`)
    .json<DocDetailResponse>();

export const getDocByPathServer = (
  resourceId: string,
  path: string,
  cookie?: string | null
): Promise<DocDetailResponse> =>
  resourceBase
    .get(`resources/${resourceId}/docs/${path}`, {
      headers: cookie ? { Cookie: cookie } : undefined,
    })
    .json<DocDetailResponse>();

export const createDoc = (
  resourceId: string,
  payload: CreateDocRequest
): Promise<DocDetailResponse> =>
  resourceApi
    .post(`resources/${resourceId}/docs`, {
      json: payload,
    })
    .json<DocDetailResponse>();

export const updateDocByPath = (
  resourceId: string,
  path: string,
  payload: UpdateDocRequest
): Promise<DocDetailResponse> =>
  resourceApi
    .put(`resources/${resourceId}/docs/${path}`, {
      json: payload,
    })
    .json<DocDetailResponse>();

export const getFixedDocByKind = (
  resourceId: string,
  kind: string
): Promise<FixedDocDetail> =>
  resourceApi
    .get(`resources/${resourceId}/fixed-docs/${kind}`)
    .json<FixedDocDetail>();

export const getFixedDocByKindServer = (
  resourceId: string,
  kind: string,
  cookie?: string | null
): Promise<FixedDocDetail> =>
  resourceBase
    .get(`resources/${resourceId}/fixed-docs/${kind}`, {
      headers: cookie ? { Cookie: cookie } : undefined,
    })
    .json<FixedDocDetail>();

export const updateFixedDocByKind = (
  resourceId: string,
  kind: string,
  payload: UpdateFixedDocRequest
): Promise<FixedDocDetail> =>
  resourceApi
    .put(`resources/${resourceId}/fixed-docs/${kind}`, {
      json: payload,
    })
    .json<FixedDocDetail>();

export const deleteDocByPath = async (
  resourceId: string,
  path: string
): Promise<void> => {
  await resourceApi.delete(`resources/${resourceId}/docs/${path}`).text();
};

export const createFolder = (
  resourceId: string,
  payload: CreateFolderRequest
): Promise<DocFolder> =>
  resourceApi
    .post(`resources/${resourceId}/folders`, {
      json: payload,
    })
    .json<DocFolder>();

export const updateFolder = (
  folderId: string,
  payload: UpdateFolderRequest
): Promise<DocFolder> =>
  resourceApi
    .put(`folders/${folderId}`, {
      json: payload,
    })
    .json<DocFolder>();

export const deleteFolder = async (folderId: string): Promise<void> => {
  await resourceApi.delete(`folders/${folderId}`).text();
};

export const fetchDocByTarget = (
  resourceId: string,
  target: ResolvedDocTarget,
  cookie?: string | null
): Promise<DocDetailResponse | FixedDocDetail> => {
  if (target.fixedKind) {
    if (cookie) {
      return getFixedDocByKindServer(resourceId, target.fixedKind, cookie);
    }
    return getFixedDocByKind(resourceId, target.fixedKind);
  }
  if (cookie) {
    return getDocByPathServer(resourceId, target.apiPath, cookie);
  }
  return getDocByPath(resourceId, target.apiPath);
};

export const updateDocByTarget = (
  resourceId: string,
  target: ResolvedDocTarget,
  payload: UpdateDocRequest | UpdateFixedDocRequest
): Promise<DocDetailResponse | FixedDocDetail> => {
  if (target.fixedKind) {
    return updateFixedDocByKind(resourceId, target.fixedKind, payload);
  }
  return updateDocByPath(
    resourceId,
    target.apiPath,
    payload as UpdateDocRequest
  );
};

export const getUploadLimits = () =>
  resourceApi.get("limits").json<{ upload_max_bytes: number }>();

export const getGameCatalog = (gameId: string) =>
  resourceApi
    .get("games", { searchParams: { game_id: gameId } })
    .json<{
      game_versions: string[];
      compatibility: { kind: string; value: string }[];
    }>();
