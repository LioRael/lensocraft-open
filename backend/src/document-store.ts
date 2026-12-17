import { and, eq, isNull } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import { HttpError } from "./contracts";
import { createPermissionPolicy } from "./permissions";
import * as s from "./schema";
export type DocumentNode = typeof s.documentNodes.$inferSelect;
export type ResourceRecord = typeof s.resources.$inferSelect;
export type DocumentDatabase = DrizzleD1Database<typeof s>;
const pathParts = (value: string) => {
  let segments: string[];
  try {
    segments = value.split("/").map((segment) => decodeURIComponent(segment));
  } catch {
    throw new HttpError(400, "Invalid document path encoding");
  }
  if (
    segments.length > 32 ||
    segments.some((segment) => !/^[a-z0-9][a-z0-9_-]{0,99}$/.test(segment))
  ) {
    throw new HttpError(400, "Invalid document path");
  }
  return segments;
};
const finalDocument = (node: DocumentNode | undefined) => {
  if (!node || node.node_type === "folder") {
    throw new HttpError(404, "Document not found");
  }
  return node;
};
const locatePath = async (
  db: DocumentDatabase,
  resourceId: string,
  value: string
) => {
  const segments = pathParts(value);
  let parentId: string | null = null;
  let result: DocumentNode | undefined;
  for (const [index, slug] of segments.entries()) {
    const [row] = await db
      .select()
      .from(s.documentNodes)
      .where(
        and(
          eq(s.documentNodes.resource_id, resourceId),
          eq(s.documentNodes.slug, slug),
          parentId
            ? eq(s.documentNodes.parent_folder_id, parentId)
            : isNull(s.documentNodes.parent_folder_id)
        )
      );
    if (!row || (index < segments.length - 1 && row.node_type !== "folder")) {
      throw new HttpError(404, "Document not found");
    }
    result = row;
    parentId = row.id;
  }
  return finalDocument(result);
};
export const createDocumentStore = (db: DocumentDatabase) => {
  const policy = createPermissionPolicy(db);
  const resource = async (id: string) => {
    const [row] = await db
      .select()
      .from(s.resources)
      .where(eq(s.resources.id, id));
    if (!row) {
      throw new HttpError(404, "Resource not found");
    }
    return row;
  };
  const nodes = async (resourceId: string) => {
    const rows = await db
      .select()
      .from(s.documentNodes)
      .where(eq(s.documentNodes.resource_id, resourceId))
      .orderBy(s.documentNodes.position, s.documentNodes.slug)
      .limit(1001);
    if (rows.length > 1000) {
      throw new HttpError(
        409,
        "Document tree exceeds this slice's bounded limit"
      );
    }
    return rows;
  };
  const findNode = async (id: string) => {
    const [row] = await db
      .select()
      .from(s.documentNodes)
      .where(eq(s.documentNodes.id, id));
    if (!row) {
      throw new HttpError(404, "Document node not found");
    }
    return row;
  };
  const read = async (
    r: ResourceRecord,
    userId: string | undefined,
    node?: DocumentNode
  ) => {
    const editor = await policy.can(r, userId, "docs.edit");
    if (
      !editor &&
      (r.status !== "published" ||
        r.visibility === "private" ||
        (node && node.status !== "published"))
    ) {
      throw new HttpError(404, "Document not found");
    }
    return editor;
  };
  const parent = async (r: ResourceRecord, id: string | null | undefined) => {
    if (!id) {
      return;
    }
    const row = await findNode(id);
    if (
      row.resource_id !== r.id ||
      row.game_id !== r.game_id ||
      row.node_type !== "folder"
    ) {
      throw new HttpError(
        400,
        "Folder must belong to the same game and resource"
      );
    }
  };
  const write = async (
    r: ResourceRecord,
    userId: string,
    permission: string
  ) => {
    await policy.requirePermission(r, userId, permission);
  };
  const insert = async (
    r: ResourceRecord,
    userId: string,
    data: Partial<DocumentNode> &
      Pick<DocumentNode, "slug" | "title" | "node_type">
  ) => {
    const records = await nodes(r.id);
    if (records.length >= 1000) {
      throw new HttpError(409, "Document limit reached");
    }
    const timestamp = new Date().toISOString();
    const [row] = await db
      .insert(s.documentNodes)
      .values({
        author_id: userId,
        created_at: timestamp,
        game_id: r.game_id,
        id: crypto.randomUUID(),
        last_editor_id: userId,
        resource_id: r.id,
        updated_at: timestamp,
        ...data,
        position:
          data.position ??
          Math.max(
            -1,
            ...records
              .filter(
                (node) =>
                  node.parent_folder_id === (data.parent_folder_id ?? null)
              )
              .map((node) => node.position)
          ) + 1,
        published_at: data.status === "published" ? timestamp : null,
      })
      .returning();
    return row;
  };
  const update = async (
    node: DocumentNode,
    userId: string,
    data: Partial<DocumentNode>,
    expected?: number
  ) => {
    const [row] = await db
      .update(s.documentNodes)
      .set({
        ...data,
        last_editor_id: userId,
        revision: node.revision + 1,
        updated_at: new Date().toISOString(),
      })
      .where(
        and(
          eq(s.documentNodes.id, node.id),
          eq(s.documentNodes.revision, expected ?? node.revision)
        )
      )
      .returning();
    if (!row) {
      throw new HttpError(
        409,
        "Document changed; your unsaved content was not applied. Reload before retrying."
      );
    }
    return row;
  };
  return {
    db,
    findNode,
    insert,
    nodes,
    parent,
    path: (r: ResourceRecord, value: string) => locatePath(db, r.id, value),
    read,
    resource,
    update,
    write,
  };
};
export type DocumentStore = ReturnType<typeof createDocumentStore>;
export const presentDocument = (node: DocumentNode) =>
  node.node_type === "fixed"
    ? { ...node, kind: node.slug }
    : { ...node, folder_id: node.parent_folder_id, type: node.node_type };
