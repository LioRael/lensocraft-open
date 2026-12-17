import type { ObjectStorage } from "@lenso/storage";
import { and, eq, inArray, notExists } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import * as s from "./schema";

// Internal maintenance operation: never registered as a public route.
// Failed rows cannot publish; persisted state makes a failed R2 cleanup retryable.
export const reconcileFailedUploads = async (
  db: DrizzleD1Database<typeof s>,
  storage: ObjectStorage
) => {
  const rows = await db
    .select()
    .from(s.files)
    .where(
      and(
        inArray(s.files.state, ["failed", "deleting"]),
        eq(s.files.storageId, storage.id),
        notExists(
          db
            .select()
            .from(s.versionFiles)
            .where(eq(s.versionFiles.file_id, s.files.fileId))
        )
      )
    )
    .orderBy(s.files.updatedAt)
    .limit(20);
  let deleted = 0;
  for (const file of rows) {
    await storage.delete(file.objectKey);
    const updated = await db
      .update(s.files)
      .set({
        revision: file.revision + 1,
        state: "deleted",
        updatedAt: Date.now(),
      })
      .where(
        and(
          eq(s.files.fileId, file.fileId),
          eq(s.files.revision, file.revision),
          eq(s.files.state, file.state)
        )
      )
      .returning();
    deleted += updated.length;
  }
  return { deleted };
};
