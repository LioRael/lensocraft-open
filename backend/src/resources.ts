import type { ObjectStorage } from "@lenso/storage";
import type { Files } from "@lenso/storage/files";
import { and, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type { z } from "zod";

import type { resourceInput, versionInput } from "./contracts";
import { HttpError } from "./contracts";
import { initialOverview } from "./document-render";
import { createPermissionPolicy } from "./permissions";
import * as s from "./schema";
import { normalizeSearch } from "./search-input";
import { uploadResourceFile } from "./uploads";
export type Resource = typeof s.resources.$inferSelect;
export interface Access {
  userId: string;
  resourceId: string;
}
const now = () => new Date().toISOString();
const publicResource = (r: Resource) =>
  r.status === "published" && r.visibility !== "private";
export const createResourceService = (
  db: DrizzleD1Database<typeof s>,
  files: Files<Access>,
  storage: ObjectStorage,
  maxUploadBytes = 16 * 1024 * 1024
) => {
  const { can, canEdit, readResource, requirePermission } =
    createPermissionPolicy(db);
  const presentResource = async (
    r: Resource,
    userId?: string,
    created = false
  ) => {
    if (!created) {
      await readResource(r, userId);
    }
    const [owner] = await db
      .select()
      .from(s.owners)
      .where(eq(s.owners.id, r.owner_id));
    const allowed = await canEdit(r, userId);
    return {
      ...r,
      categories: await db
        .select({ category: s.categories })
        .from(s.resourceCategories)
        .innerJoin(
          s.categories,
          and(
            eq(s.resourceCategories.game_id, s.categories.game_id),
            eq(s.resourceCategories.resource_type, s.categories.resource_type),
            eq(s.resourceCategories.slug, s.categories.slug)
          )
        )
        .where(eq(s.resourceCategories.resource_id, r.id))
        .then((rows) =>
          rows.map((row) => ({
            ...row.category,
            id: `${row.category.game_id}:${row.category.resource_type}:${row.category.slug}`,
          }))
        ),
      discord_url: r.discord_url,
      downloads: r.downloads,
      followers: r.followers,
      icon_url: r.icon_url,
      issues_url: r.issues_url,
      owner: {
        handle: owner.handle,
        id: owner.id,
        name: owner.name,
        type: owner.type,
      },
      permissions: {
        can_create_docs: await can(r, userId, "docs.create"),
        can_delete: false,
        can_delete_docs: await can(r, userId, "docs.delete"),
        can_edit: allowed,
        can_edit_docs: await can(r, userId, "docs.edit"),
        can_publish: allowed,
        can_transfer: false,
        is_owner:
          owner.type === "user"
            ? owner.id === userId
            : owner.user_id === userId,
        is_team_member: owner.type === "team" && allowed,
      },
      source_url: r.source_url,
      tags: await db
        .select({ tag: s.resourceTags.tag })
        .from(s.resourceTags)
        .where(eq(s.resourceTags.resource_id, r.id))
        .orderBy(s.resourceTags.tag)
        .then((rows) => rows.map((row) => row.tag)),
      wiki_url: r.wiki_url,
    };
  };
  const findResource = async (handle: string, slug: string) => {
    const [row] = await db
      .select({ resource: s.resources })
      .from(s.resources)
      .innerJoin(s.owners, eq(s.resources.owner_id, s.owners.id))
      .where(and(eq(s.owners.handle, handle), eq(s.resources.slug, slug)));
    if (!row) {
      throw new HttpError(404, "Resource not found");
    }
    return row.resource;
  };
  const versionRecord = async (r: Resource, id: string) => {
    const [v] = await db
      .select()
      .from(s.versions)
      .where(and(eq(s.versions.id, id), eq(s.versions.resource_id, r.id)));
    if (!v) {
      throw new HttpError(404, "Version not found");
    }
    return v;
  };
  const presentVersion = async (
    v: typeof s.versions.$inferSelect,
    origin: string
  ) => {
    const [games, compatibility, attached] = await Promise.all([
      db
        .select()
        .from(s.versionGames)
        .where(eq(s.versionGames.version_id, v.id)),
      db
        .select()
        .from(s.versionCompatibility)
        .where(eq(s.versionCompatibility.version_id, v.id)),
      db
        .select({
          file: s.files,
          primary: s.versionFiles.is_primary,
          upload: s.uploads,
        })
        .from(s.versionFiles)
        .innerJoin(s.files, eq(s.versionFiles.file_id, s.files.fileId))
        .innerJoin(s.uploads, eq(s.uploads.file_id, s.files.fileId))
        .where(eq(s.versionFiles.version_id, v.id)),
    ]);
    return {
      ...v,
      downloads: 0,
      files: attached.map(({ file, upload, primary }) => ({
        created_at: new Date(file.createdAt).toISOString(),
        download_url: `${origin}/files/${file.fileId}/download`,
        file_id: file.fileId,
        file_size: file.size,
        file_type: file.filename.split(".").at(-1),
        filename: file.filename,
        hash_sha1: upload.hash_sha1,
        hash_sha512: upload.hash_sha512,
        id: file.fileId,
        is_primary: primary,
      })),
      game_versions: games.map((x) => x.version),
      loaders: compatibility
        .filter((x) => x.kind === "loader")
        .map((x) => x.value),
      server_types: compatibility
        .filter((x) => x.kind === "server")
        .map((x) => x.value),
      shader_loaders: compatibility
        .filter((x) => x.kind === "shader")
        .map((x) => x.value),
    };
  };
  const validateCompatibility = async (
    r: Resource,
    data: z.infer<typeof versionInput>
  ) => {
    if (!data.game_versions.length) {
      throw new HttpError(400, "At least one game version required");
    }
    const [games, compatibility] = await Promise.all([
      db
        .select()
        .from(s.gameVersions)
        .where(eq(s.gameVersions.game_id, r.game_id)),
      db
        .select()
        .from(s.compatibility)
        .where(eq(s.compatibility.game_id, r.game_id)),
    ]);
    if (data.game_versions.some((v) => !games.some((g) => g.version === v))) {
      throw new HttpError(400, "Game version does not belong to this game");
    }
    for (const [kind, values] of [
      ["loader", data.loaders],
      ["server", data.server_types],
      ["shader", data.shader_loaders],
    ] as const) {
      if (
        values.some(
          (value) =>
            !compatibility.some((c) => c.kind === kind && c.value === value)
        )
      ) {
        throw new HttpError(400, "Compatibility does not belong to this game");
      }
      if (
        values.length &&
        r.game_id === "minecraft" &&
        ((kind === "loader" && !["mod", "modpack"].includes(r.resource_type)) ||
          (kind === "server" && r.resource_type !== "plugin") ||
          (kind === "shader" && r.resource_type !== "shaderpack"))
      ) {
        throw new HttpError(
          400,
          "Compatibility kind does not match resource type"
        );
      }
    }
  };
  const getVersion = async (
    r: Resource,
    id: string,
    userId?: string,
    origin = ""
  ) => {
    await readResource(r, userId);
    const v = await versionRecord(r, id);
    if (v.status !== "published" && !(await canEdit(r, userId))) {
      throw new HttpError(404, "Version not found");
    }
    return presentVersion(v, origin);
  };
  const validateVersionFiles = async (
    r: Resource,
    userId: string,
    attached: z.infer<typeof versionInput>["files"]
  ) => {
    for (const f of attached) {
      const record = await files.metadata(
        { resourceId: r.id, userId },
        f.file_id
      );
      const [upload] = await db
        .select()
        .from(s.uploads)
        .where(
          and(eq(s.uploads.file_id, f.file_id), eq(s.uploads.resource_id, r.id))
        );
      if (record.state !== "ready" || !upload) {
        throw new HttpError(409, "File not validated");
      }
    }
  };
  const verifyVersionObjects = async (id: string) => {
    const attached = await db
      .select({ file: s.files })
      .from(s.versionFiles)
      .innerJoin(s.files, eq(s.files.fileId, s.versionFiles.file_id))
      .where(eq(s.versionFiles.version_id, id));
    if (!attached.length) {
      throw new HttpError(409, "No files");
    }
    for (const { file } of attached) {
      const object = await storage.head(file.objectKey);
      if (
        file.state !== "ready" ||
        !object ||
        object.etag !== file.etag ||
        object.size !== file.size
      ) {
        throw new HttpError(409, "File validation failed");
      }
    }
  };
  return {
    async catalog(game_id: string) {
      const [games, versions, compatibility] = await Promise.all([
        db.select().from(s.games).where(eq(s.games.id, game_id)),
        db
          .select()
          .from(s.gameVersions)
          .where(eq(s.gameVersions.game_id, game_id)),
        db
          .select()
          .from(s.compatibility)
          .where(eq(s.compatibility.game_id, game_id)),
      ]);
      if (!games.length) {
        throw new HttpError(404, "Game not found");
      }
      return {
        compatibility,
        game: games[0],
        game_versions: versions.map((v) => v.version),
      };
    },
    async checkSlug(userId: string, ownerId: string, slug: string) {
      await requirePermission(
        { owner_id: ownerId },
        userId,
        "resources.create"
      );
      const rows = await db
        .select()
        .from(s.resources)
        .where(
          and(eq(s.resources.owner_id, ownerId), eq(s.resources.slug, slug))
        );
      return { available: rows.length === 0 };
    },
    async create(userId: string, data: z.infer<typeof resourceInput>) {
      if (data.owner_type === "user" && data.owner_id !== userId) {
        throw new HttpError(403, "Owner mismatch");
      }
      await requirePermission(
        { owner_id: data.owner_id },
        userId,
        "resources.create"
      );
      const [owner] = await db
        .select()
        .from(s.owners)
        .where(eq(s.owners.id, data.owner_id));
      if (owner.type !== data.owner_type) {
        throw new HttpError(400, "Owner type mismatch");
      }
      const t = now();
      const r = {
        ...data,
        created_at: t,
        description: data.description ?? null,
        discord_url: null,
        downloads: 0,
        followers: 0,
        icon_url: null,
        id: crypto.randomUUID(),
        issues_url: null,
        license: data.license ?? null,
        published_at: null,
        revision: 1,
        search_text: normalizeSearch(`${data.name} ${data.summary}`),
        source_url: null,
        status: "draft",
        updated_at: t,
        wiki_url: null,
      };
      await db.batch([
        db.insert(s.resources).values(r),
        db.insert(s.documentNodes).values(initialOverview(r, userId)),
      ]);
      return presentResource(r, userId, true);
    },
    async createVersion(
      r: Resource,
      userId: string,
      data: z.infer<typeof versionInput>,
      origin = ""
    ) {
      await requirePermission(r, userId, "resources.edit");
      await validateCompatibility(r, data);
      if (
        data.files.filter((f) => f.is_primary).length !== 1 ||
        new Set(data.files.map((f) => f.file_id)).size !== data.files.length
      ) {
        throw new HttpError(
          400,
          "Exactly one primary and distinct files required"
        );
      }
      await validateVersionFiles(r, userId, data.files);
      const t = now();
      const id = crypto.randomUUID();
      await db.batch([
        db.insert(s.versions).values({
          changelog: data.changelog ?? null,
          created_at: t,
          featured: data.featured,
          game_id: r.game_id,
          id,
          name: data.name ?? null,
          resource_id: r.id,
          status: "draft",
          updated_at: t,
          version_number: data.version_number,
          version_type: data.version_type,
        }),
        db.insert(s.versionGames).values(
          [...new Set(data.game_versions)].map((version) => ({
            game_id: r.game_id,
            version,
            version_id: id,
          }))
        ),
        ...(
          [
            ["loader", data.loaders],
            ["server", data.server_types],
            ["shader", data.shader_loaders],
          ] as const
        ).flatMap(([kind, values]) =>
          values.length
            ? [
                db.insert(s.versionCompatibility).values(
                  [...new Set(values)].map((value) => ({
                    game_id: r.game_id,
                    kind,
                    value,
                    version_id: id,
                  }))
                ),
              ]
            : []
        ),
        db
          .insert(s.versionFiles)
          .values(
            data.files.map((f) => ({ resource_id: r.id, version_id: id, ...f }))
          ),
      ]);
      return presentVersion(await versionRecord(r, id), origin);
    },
    async download(
      fileId: string,
      userId: string | undefined,
      signal: AbortSignal
    ) {
      const [row] = await db
        .select({ file: s.files, resource: s.resources, version: s.versions })
        .from(s.versionFiles)
        .innerJoin(s.files, eq(s.files.fileId, s.versionFiles.file_id))
        .innerJoin(s.versions, eq(s.versions.id, s.versionFiles.version_id))
        .innerJoin(s.resources, eq(s.resources.id, s.versions.resource_id))
        .where(eq(s.files.fileId, fileId));
      if (
        !row ||
        row.version.status !== "published" ||
        (!publicResource(row.resource) &&
          !(await canEdit(row.resource, userId)))
      ) {
        throw new HttpError(404, "Published file not found");
      }
      if (row.file.state !== "ready") {
        throw new HttpError(409, "File unavailable");
      }
      // Publication/owner policy above authorizes this internal Lenso file scope.
      const object = await files.read(
        { resourceId: row.resource.id, userId: row.file.ownerId ?? "" },
        fileId,
        { signal }
      );
      await db
        .update(s.resources)
        .set({ downloads: sql`${s.resources.downloads}+1` })
        .where(eq(s.resources.id, row.resource.id));
      return new Response(object.body, {
        headers: {
          "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(row.file.filename)}`,
          "content-length": String(row.file.size),
          "content-type": "application/zip",
          etag: object.metadata.etag ?? "",
          "x-content-type-options": "nosniff",
        },
      });
    },
    async ensureUser(p: {
      id: string;
      username: string;
      display_name?: string | null;
    }) {
      await db
        .insert(s.owners)
        .values({
          handle: p.username,
          id: p.id,
          name: p.display_name ?? p.username,
          type: "user",
        })
        .onConflictDoNothing();
    },
    findResource,
    getVersion,
    async listVersions(r: Resource, userId?: string, origin = "") {
      await readResource(r, userId);
      const allowed = await canEdit(r, userId);
      const versions = await db
        .select()
        .from(s.versions)
        .where(eq(s.versions.resource_id, r.id));
      return Promise.all(
        versions
          .filter((v) => allowed || v.status === "published")
          .map((v) => presentVersion(v, origin))
      );
    },
    presentResource,
    async publishResource(r: Resource, userId: string) {
      await requirePermission(r, userId, "resources.edit");
      const published = await db
        .select()
        .from(s.versions)
        .where(
          and(
            eq(s.versions.resource_id, r.id),
            eq(s.versions.status, "published")
          )
        )
        .limit(1);
      if (!published.length) {
        throw new HttpError(409, "Publish a validated version first");
      }
      if (!["draft", "published"].includes(r.status)) {
        throw new HttpError(409, "Resource cannot be published");
      }
      const t = now();
      await db
        .update(s.resources)
        .set({ published_at: t, status: "published", updated_at: t })
        .where(and(eq(s.resources.id, r.id), eq(s.resources.status, "draft")));
      const [updated] = await db
        .select()
        .from(s.resources)
        .where(eq(s.resources.id, r.id));
      return presentResource(updated, userId);
    },
    async publishVersion(r: Resource, userId: string, id: string, origin = "") {
      await requirePermission(r, userId, "resources.edit");
      const v = await versionRecord(r, id);
      if (!["draft", "published"].includes(v.status)) {
        throw new HttpError(409, "Version cannot be published");
      }
      await verifyVersionObjects(id);
      const t = now();
      await db
        .update(s.versions)
        .set({ published_at: t, status: "published", updated_at: t })
        .where(and(eq(s.versions.id, id), eq(s.versions.status, "draft")));
      return presentVersion(await versionRecord(r, id), origin);
    },
    requirePermission,
    async setCategories(r: Resource, userId: string, categories: string[]) {
      await requirePermission(r, userId, "resources.edit");
      const catalog = await db
        .select()
        .from(s.categories)
        .where(
          and(
            eq(s.categories.game_id, r.game_id),
            eq(s.categories.resource_type, r.resource_type)
          )
        );
      if (
        new Set(categories).size !== categories.length ||
        categories.some(
          (slug) => !catalog.some((category) => category.slug === slug)
        )
      ) {
        throw new HttpError(
          400,
          "Category does not belong to this game and resource type"
        );
      }
      const removal = db
        .delete(s.resourceCategories)
        .where(eq(s.resourceCategories.resource_id, r.id));
      await (categories.length
        ? db.batch([
            removal,
            db.insert(s.resourceCategories).values(
              categories.map((slug) => ({
                game_id: r.game_id,
                resource_id: r.id,
                resource_type: r.resource_type,
                slug,
              }))
            ),
          ])
        : removal);
      return presentResource(r, userId);
    },
    async upload(r: Resource, userId: string, request: Request) {
      await requirePermission(r, userId, "resources.edit");
      return uploadResourceFile(
        db,
        files,
        storage.id,
        { resourceId: r.id, userId },
        request,
        maxUploadBytes
      );
    },
  };
};
