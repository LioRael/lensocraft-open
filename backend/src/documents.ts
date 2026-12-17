import { and, eq } from "drizzle-orm";
import type { z } from "zod";

import { HttpError } from "./contracts";
import type { docCreate, docUpdate, fixedUpdate } from "./document-input";
import { fixedKinds } from "./document-input";
import { renderDocument } from "./document-render";
import { createDocumentStore, presentDocument } from "./document-store";
import type { DocumentDatabase, DocumentNode } from "./document-store";
import { documentTree } from "./document-tree";
import * as s from "./schema";
const publishedAt = (node: DocumentNode, status: string | undefined) => {
  if (status === "published") {
    return node.published_at ?? new Date().toISOString();
  }
  return status ? null : node.published_at;
};
const contentUpdate = (
  node: DocumentNode,
  data: z.infer<typeof fixedUpdate>
) => ({
  ...data,
  content_html:
    data.content === undefined
      ? node.content_html
      : renderDocument(data.content),
  published_at: publishedAt(node, data.status),
});
export const createDocumentService = (db: DocumentDatabase) => {
  const store = createDocumentStore(db);
  const get = async (resourceId: string, path: string, userId?: string) => {
    const r = await store.resource(resourceId);
    const node = await store.path(r, path);
    await store.read(r, userId, node);
    return presentDocument(node);
  };
  return {
    async create(
      resourceId: string,
      userId: string,
      data: z.infer<typeof docCreate>
    ) {
      const r = await store.resource(resourceId);
      await store.write(r, userId, "docs.create");
      await store.parent(r, data.folder_id);
      const { folder_id, ...record } = data;
      const node = await store.insert(r, userId, {
        ...record,
        content_html: renderDocument(data.content),
        node_type: "regular",
        parent_folder_id: folder_id ?? null,
      });
      return presentDocument(node);
    },
    fixed(resourceId: string, kind: string, userId?: string) {
      if (!fixedKinds.includes(kind as (typeof fixedKinds)[number])) {
        throw new HttpError(400, "Unknown fixed document kind");
      }
      return get(resourceId, kind, userId);
    },
    get,
    async overview(
      resourceId: string,
      userId: string | undefined,
      drafts: boolean
    ) {
      const r = await store.resource(resourceId);
      const editor = await store.read(r, userId);
      if (drafts && !editor) {
        throw new HttpError(
          403,
          "Document edit permission required for drafts"
        );
      }
      return documentTree(await store.nodes(r.id), drafts);
    },
    async remove(resourceId: string, path: string, userId: string) {
      const r = await store.resource(resourceId);
      await store.write(r, userId, "docs.delete");
      const node = await store.path(r, path);
      if (node.node_type === "fixed") {
        throw new HttpError(
          400,
          "Fixed documents cannot be deleted by document path"
        );
      }
      await db
        .delete(s.documentNodes)
        .where(
          and(
            eq(s.documentNodes.id, node.id),
            eq(s.documentNodes.resource_id, r.id)
          )
        );
    },
    async update(
      resourceId: string,
      path: string,
      userId: string,
      data: z.infer<typeof docUpdate>
    ) {
      const r = await store.resource(resourceId);
      await store.write(r, userId, "docs.edit");
      const node = await store.path(r, path);
      if (
        node.node_type === "fixed" &&
        (data.slug !== undefined ||
          data.folder_id !== undefined ||
          data.title !== undefined)
      ) {
        throw new HttpError(400, "Fixed document identity cannot be changed");
      }
      await store.parent(r, data.folder_id);
      const { expected_revision, folder_id, ...changes } = data;
      const updated = await store.update(
        node,
        userId,
        {
          ...contentUpdate(node, changes),
          ...(folder_id === undefined ? {} : { parent_folder_id: folder_id }),
        },
        expected_revision
      );
      return presentDocument(updated);
    },
  };
};
