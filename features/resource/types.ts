import type { LucideIcon } from "lucide-react";
import {
  Box,
  Brush,
  FileCode,
  Map as MapIcon,
  Package,
  Puzzle,
  Sparkles,
} from "lucide-react";

export const RESOURCE_TYPES = [
  { accent: "text-blue-500", icon: Box, id: "mod" },
  { accent: "text-emerald-500", icon: Puzzle, id: "plugin" },
  { accent: "text-orange-500", icon: MapIcon, id: "map" },
  { accent: "text-purple-500", icon: Brush, id: "resourcepack" },
  { accent: "text-amber-500", icon: Sparkles, id: "shaderpack" },
  { accent: "text-cyan-500", icon: FileCode, id: "datapack" },
  { accent: "text-rose-500", icon: Package, id: "modpack" },
] as const satisfies readonly {
  id: string;
  icon: LucideIcon;
  accent: string;
}[];

export type ResourceType = (typeof RESOURCE_TYPES)[number]["id"];

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  resource_type: ResourceType;
}

export type ResourceOwnerType = "user" | "team";

export type ResourceVisibility = "public" | "private" | "unlisted";

export type ResourceStatus =
  | "draft"
  | "pending"
  | "published"
  | "rejected"
  | "archived";

export type ExploreSortField =
  | "relevance"
  | "newest"
  | "updated"
  | "downloads"
  | "followers"
  | "published";

export type SortOrder = "asc" | "desc";

export interface Owner {
  id: string;
  type: "team" | "user";
  name: string;
  handle: string;
}

export interface Permission {
  can_edit: boolean;
  can_delete: boolean;
  can_publish: boolean;
  can_transfer: boolean;
  can_create_docs: boolean;
  can_edit_docs: boolean;
  can_delete_docs: boolean;
  is_owner: boolean;
  is_team_member: boolean;
}

export interface ResourceQuery {
  include_categories?: boolean;
  include_loaders?: boolean;
  include_tags?: boolean;
  include_game_versions?: boolean;
  include_shader_loaders?: boolean;
  include_server_types?: boolean;
}

export type GameId = "minecraft" | "hytale";

export interface Resource {
  revision?: number;
  game_id?: GameId;
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string | null;
  resource_type: ResourceType;
  owner: Owner;
  icon_url: string | null;
  status: ResourceStatus;
  visibility: ResourceVisibility;
  license: string | null;
  source_url: string | null;
  issues_url: string | null;
  wiki_url: string | null;
  discord_url: string | null;
  downloads: number;
  followers: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  permissions: Permission | null;
  categories: Category[];
  tags: string[];
}

export interface CreateResourceRequest {
  game_id?: GameId;
  slug: string;
  name: string;
  summary: string;
  description?: string;
  resource_type: ResourceType;
  owner_type: ResourceOwnerType;
  owner_id: string;
  icon_url?: string;
  visibility?: ResourceVisibility;
  license?: string;
  source_url?: string;
  issues_url?: string;
  wiki_url?: string;
  discord_url?: string;
}

export interface UpdateResourceRequest {
  expected_revision?: number;
  name?: string;
  slug?: string;
  summary?: string;
  description?: string;
  icon_url?: string | null;
  visibility?: ResourceVisibility;
  license?: string | null;
  source_url?: string | null;
  issues_url?: string | null;
  wiki_url?: string | null;
  discord_url?: string | null;
}

export interface ExploreParams {
  game_id?: GameId;
  type: ResourceType;
  status?: ResourceStatus;
  visibility?: ResourceVisibility;
  license?: string;
  license_exclude?: string[];
  q?: string;
  sort?: ExploreSortField;
  order?: SortOrder;
  limit?: number;
  offset?: number;
  categories?: string[];
  categories_exclude?: string[];
  tags?: string[];
  tags_exclude?: string[];
  loaders?: string[];
  loaders_exclude?: string[];
  server_types?: string[];
  server_types_exclude?: string[];
  shader_loaders?: string[];
  shader_loaders_exclude?: string[];
  game_versions?: string[];
  game_versions_exclude?: string[];
}

export interface ExploreFilters {
  game_id?: GameId;
  resource_type: ResourceType;
  status?: ResourceStatus;
  visibility?: ResourceVisibility;
  license?: string;
  q?: string;
  categories?: {
    include?: string[];
    exclude?: string[];
  };
  tags?: {
    include?: string[];
    exclude?: string[];
  };
  loaders?: {
    include?: string[];
    exclude?: string[];
  };
  server_types?: {
    include?: string[];
    exclude?: string[];
  };
  shader_loaders?: {
    include?: string[];
    exclude?: string[];
  };
  game_versions?: {
    include?: string[];
    exclude?: string[];
  };
  license_exclude?: string[];
}

export interface ExploreResponse {
  items: Resource[];
  total: number;
  limit: number;
  offset: number;
  filters: ExploreFilters;
  sort: ExploreSortField;
  order: SortOrder;
}

export interface ResourceSlugAvailabilityResponse {
  available: boolean;
}

// API response types for docs
export type DocStatus = "draft" | "published" | "archived";

export interface DocTreeDocument {
  id: string;
  slug: string;
  title: string;
  position: number;
}

export interface DocFolderTreeNode {
  id: string;
  slug: string;
  title: string;
  position: number;
  children: DocFolderTreeNode[];
  documents: DocTreeDocument[];
}

export interface FixedDocSummary {
  kind: string;
  status: DocStatus;
  exists: boolean;
  is_required: boolean;
}

export interface DocsOverviewResponse {
  fixed_documents: FixedDocSummary[];
  folders: DocFolderTreeNode[];
  root_documents: DocTreeDocument[];
  total_count: number;
}

interface BaseDocDetail {
  revision?: number;
  id: string;
  content: string;
  content_html: string;
  resource_id: string;
  status: DocStatus;
  author_id: string;
  last_editor_id: string;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
}

export type RegularDocDetail = BaseDocDetail & {
  slug: string;
  title: string;
  folder_id: string | null;
  position: number;
};

export type FixedDocDetail = BaseDocDetail & {
  kind: string;
  title?: string;
};

export type DocDetailResponse = RegularDocDetail | FixedDocDetail;

export interface CreateDocRequest {
  slug: string;
  title: string;
  content: string;
  folder_id?: string | null;
  status?: DocStatus;
}

export interface UpdateDocRequest {
  expected_revision?: number;
  slug?: string;
  title?: string;
  content?: string;
  folder_id?: string | null;
  position?: number;
  status?: DocStatus;
}

export interface UpdateFixedDocRequest {
  expected_revision?: number;
  content?: string;
  status?: DocStatus;
}

export interface CreateFolderRequest {
  slug: string;
  title: string;
  parent_folder_id?: string | null;
}

export interface UpdateFolderRequest {
  expected_revision?: number;
  slug?: string;
  title?: string;
  parent_folder_id?: string | null;
  position?: number;
}

export interface DocFolder {
  id: string;
  slug: string;
  title: string;
  resource_id: string;
  parent_folder_id: string | null;
  position: number;
  author_id: string;
  created_at: string;
  updated_at: string;
}

export interface ResourceVersion {
  id: string;
  version_number: string;
  version_name: string | null;
  changelog: string | null;
  resource_id: string;
  downloads: number;
  file_size: number;
  file_url: string;
  game_versions: string[];
  loaders: string[];
  release_type: "release" | "beta" | "alpha";
  status: VersionStatus;
  published_at: string;
  created_at: string;
  updated_at: string;
}

export type VersionType = "alpha" | "beta" | "release";

export type VersionStatus =
  | "draft"
  | "pending"
  | "published"
  | "rejected"
  | "archived";

export interface VersionFileResponse {
  id: string;
  filename: string;
  file_size: number;
  hash_sha1: string | null;
  hash_sha512: string | null;
  download_url: string;
  is_primary: boolean;
  file_type: string | null;
  created_at: string;
}

export interface CreateVersionFileRequest {
  file_id: string;
  is_primary: boolean;
}

export interface UploadedResourceFile {
  file_id: string;
  filename: string;
  file_size: number;
  hash_sha1: string;
  hash_sha512: string;
  file_type: string;
}

export interface CreateResourceVersionRequest {
  version_number: string;
  version_type: VersionType;
  name?: string | null;
  changelog?: string | null;
  featured?: boolean;
  publish?: boolean;
  loaders?: string[];
  game_versions?: string[];
  files: CreateVersionFileRequest[];
}

export interface ResourceVersionResponse {
  id: string;
  resource_id: string;
  version_number: string;
  version_type: VersionType;
  name: string | null;
  changelog: string | null;
  status: VersionStatus;
  featured: boolean;
  downloads: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  loaders?: string[];
  game_versions?: string[];
  files?: VersionFileResponse[];
}

export interface ResourceVersionsResponse {
  items: ResourceVersionResponse[];
  total: number;
  limit: number;
  offset: number;
}
