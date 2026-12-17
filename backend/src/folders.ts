import { eq } from "drizzle-orm";
import type { z } from "zod";

import { HttpError } from "./contracts";
import type { folderCreate, folderUpdate } from "./document-input";
import { createDocumentStore } from "./document-store";
import type { DocumentDatabase, DocumentNode } from "./document-store";
import * as s from "./schema";
const presentFolder = (node: DocumentNode) => ({ ...node });
export const createFolderService = (db: DocumentDatabase) => {
  const store = createDocumentStore(db);
  const existing = async (id: string, userId: string, permission: string) => {
    const node = await store.findNode(id);
    if (node.node_type !== "folder") {
      throw new HttpError(404, "Folder not found");
    }
    const resource = await store.resource(node.resource_id);
    await store.write(resource, userId, permission);
    return { node, resource };
  };
  return {
    async create(
      resourceId: string,
      userId: string,
      data: z.infer<typeof folderCreate>
    ) {
      const r = await store.resource(resourceId);
      await store.write(r, userId, "docs.create");
      await store.parent(r, data.parent_folder_id);
      return presentFolder(
        await store.insert(r, userId, {
          ...data,
          node_type: "folder",
          parent_folder_id: data.parent_folder_id ?? null,
        })
      );
    },
    async remove(id: string, userId: string) {
      const { node } = await existing(id, userId, "docs.delete");
      await db.delete(s.documentNodes).where(eq(s.documentNodes.id, node.id));
    },
    async update(
      id: string,
      userId: string,
      data: z.infer<typeof folderUpdate>
    ) {
      const { node, resource } = await existing(id, userId, "docs.edit");
      await store.parent(resource, data.parent_folder_id);
      const { expected_revision, ...changes } = data;
      return presentFolder(
        await store.update(node, userId, changes, expected_revision)
      );
    },
  };
};
