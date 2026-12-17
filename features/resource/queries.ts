import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";

import {
  checkResourceSlugAvailability,
  createDoc,
  createFolder,
  createResource,
  createResourceVersion,
  deleteDocByPath,
  deleteFolder,
  exploreResources,
  getCategories,
  getResourceBySlug,
  publishResourceVersion,
  updateDocByPath,
  updateDocByTarget,
  updateFixedDocByKind,
  updateFolder,
  updateResource,
  updateResourceCategories,
  updateResourceTags,
} from "./api";
import type {
  CreateDocRequest,
  CreateFolderRequest,
  CreateResourceRequest,
  CreateResourceVersionRequest,
  ExploreParams,
  ResourceType,
  UpdateDocRequest,
  UpdateFixedDocRequest,
  UpdateFolderRequest,
  UpdateResourceRequest,
} from "./types";

export const resourceKeys = {
  all: ["resources"] as const,
  detail: (handle: string, resourceSlug: string) =>
    [...resourceKeys.all, "detail", handle, resourceSlug] as const,
  explore: (params: ExploreParams) =>
    [...resourceKeys.all, "explore", params] as const,
  slugAvailability: (ownerId: string, slug: string) =>
    [...resourceKeys.all, "slug", ownerId, slug] as const,
};

export const categoryKeys = {
  all: ["categories"] as const,
  byType: (resourceType?: ResourceType, gameId = "minecraft") =>
    [...categoryKeys.all, gameId, resourceType] as const,
};

export const docKeys = {
  all: ["docs"] as const,
  detail: (resourceId: string, path: string) =>
    [...docKeys.all, "detail", resourceId, path] as const,
  list: (resourceId: string) => [...docKeys.all, "list", resourceId] as const,
};

export const resourceDetailOptions = (handle: string, resourceSlug: string) =>
  queryOptions({
    queryFn: () => getResourceBySlug(handle, resourceSlug),
    queryKey: resourceKeys.detail(handle, resourceSlug),
  });

export const useResourceDetail = (handle: string, resourceSlug: string) =>
  useSuspenseQuery(resourceDetailOptions(handle, resourceSlug));

export const exploreResourcesOptions = (params: ExploreParams) =>
  queryOptions({
    queryFn: () => exploreResources(params),
    queryKey: resourceKeys.explore(params),
  });

export const useExploreResources = (params: ExploreParams) =>
  useQuery({
    ...exploreResourcesOptions(params),
  });

export const slugAvailabilityOptions = (ownerId: string, slug: string) =>
  queryOptions({
    queryFn: () => checkResourceSlugAvailability(ownerId, slug),
    queryKey: resourceKeys.slugAvailability(ownerId, slug),
    retry: false,
    staleTime: 30_000,
  });

export const useSlugAvailability = (
  ownerId: string,
  slug: string,
  enabled = true
) =>
  useQuery({
    ...slugAvailabilityOptions(ownerId, slug),
    enabled: enabled && ownerId.length > 0 && slug.length > 0,
  });

export const categoriesOptions = (
  resourceType?: ResourceType,
  gameId = "minecraft"
) =>
  queryOptions({
    queryFn: () => getCategories(resourceType, gameId),
    queryKey: categoryKeys.byType(resourceType, gameId),
    staleTime: 5 * 60 * 1000,
  });

export const useCategories = (
  resourceType?: ResourceType,
  gameId = "minecraft"
) => useSuspenseQuery(categoriesOptions(resourceType, gameId));

export const useCreateResource = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateResourceRequest) => createResource(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: resourceKeys.all });
    },
  });
};

export const useCreateResourceVersion = (
  handle: string,
  resourceSlug: string
) =>
  useMutation({
    mutationFn: (payload: CreateResourceVersionRequest) =>
      createResourceVersion(handle, resourceSlug, payload),
  });

export const usePublishResourceVersion = (
  handle: string,
  resourceSlug: string
) =>
  useMutation({
    mutationFn: (versionId: string) =>
      publishResourceVersion(handle, resourceSlug, versionId),
  });

export const useUpdateResource = (handle: string, resourceSlug: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateResourceRequest) =>
      updateResource(handle, resourceSlug, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(resourceKeys.detail(handle, resourceSlug), data);
      if (data.slug !== resourceSlug) {
        queryClient.setQueryData(resourceKeys.detail(handle, data.slug), data);
      }
      queryClient.invalidateQueries({ queryKey: resourceKeys.all });
    },
  });
};

export const useUpdateResourceCategories = (
  handle: string,
  resourceSlug: string
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (categories: string[]) =>
      updateResourceCategories(handle, resourceSlug, categories),
    onSuccess: (data) => {
      queryClient.setQueryData(resourceKeys.detail(handle, resourceSlug), data);
      queryClient.invalidateQueries({ queryKey: resourceKeys.all });
    },
  });
};

export const useUpdateResourceTags = (handle: string, resourceSlug: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (tags: string[]) =>
      updateResourceTags(handle, resourceSlug, tags),
    onSuccess: (data) => {
      queryClient.setQueryData(resourceKeys.detail(handle, resourceSlug), data);
      queryClient.invalidateQueries({ queryKey: resourceKeys.all });
    },
  });
};

export const useCreateDoc = (resourceId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateDocRequest) => createDoc(resourceId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: docKeys.list(resourceId) });
    },
  });
};

export const useUpdateDoc = (resourceId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      path,
      payload,
    }: {
      path: string;
      payload: UpdateDocRequest;
    }) => updateDocByPath(resourceId, path, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: docKeys.detail(resourceId, variables.path),
      });
      queryClient.invalidateQueries({ queryKey: docKeys.list(resourceId) });
    },
  });
};

export const useDeleteDoc = (resourceId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (path: string) => deleteDocByPath(resourceId, path),
    onSuccess: (_data, path) => {
      queryClient.invalidateQueries({ queryKey: docKeys.list(resourceId) });
      queryClient.invalidateQueries({
        queryKey: docKeys.detail(resourceId, path),
      });
    },
  });
};

export const useUpdateFixedDoc = (resourceId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      kind,
      payload,
    }: {
      kind: string;
      payload: UpdateFixedDocRequest;
    }) => updateFixedDocByKind(resourceId, kind, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: docKeys.detail(resourceId, variables.kind),
      });
      queryClient.invalidateQueries({ queryKey: docKeys.list(resourceId) });
    },
  });
};

export const useUpdateDocByTarget = (resourceId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      target,
      payload,
    }: {
      target: { apiPath: string; fixedKind?: string };
      payload: UpdateDocRequest | UpdateFixedDocRequest;
    }) => updateDocByTarget(resourceId, target, payload),
    onSuccess: (_data, variables) => {
      const key = variables.target.fixedKind ?? variables.target.apiPath;
      queryClient.invalidateQueries({
        queryKey: docKeys.detail(resourceId, key),
      });
      queryClient.invalidateQueries({ queryKey: docKeys.list(resourceId) });
    },
  });
};

export const useCreateFolder = (resourceId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateFolderRequest) =>
      createFolder(resourceId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: docKeys.list(resourceId) });
    },
  });
};

export const useUpdateFolder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      folderId,
      payload,
    }: {
      folderId: string;
      payload: UpdateFolderRequest;
    }) => updateFolder(folderId, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: docKeys.list(data.resource_id),
      });
    },
  });
};

export const useDeleteFolder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      folderId,
      resourceId: _resourceId,
    }: {
      folderId: string;
      resourceId: string;
    }) => deleteFolder(folderId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: docKeys.list(variables.resourceId),
      });
    },
  });
};
