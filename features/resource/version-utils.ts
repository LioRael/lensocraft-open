import type {
  ResourceVersion,
  ResourceVersionResponse,
  VersionFileResponse,
} from "./types";

const pickPrimaryFile = (
  files: VersionFileResponse[] | undefined
): VersionFileResponse | null => {
  if (!files || files.length === 0) {
    return null;
  }

  return files.find((file) => file.is_primary) ?? files[0];
};

export const mapVersionResponse = (
  version: ResourceVersionResponse
): ResourceVersion => {
  const primaryFile = pickPrimaryFile(version.files);

  return {
    changelog: version.changelog,
    created_at: version.created_at,
    downloads: version.downloads,
    file_size: primaryFile?.file_size ?? 0,
    file_url: primaryFile?.download_url ?? "#",
    game_versions: version.game_versions ?? [],
    id: version.id,
    loaders: version.loaders ?? [],
    published_at: version.published_at ?? version.created_at,
    release_type: version.version_type,
    resource_id: version.resource_id,
    status: version.status,
    updated_at: version.updated_at,
    version_name: version.name,
    version_number: version.version_number,
  };
};
