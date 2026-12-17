import { and, eq } from "drizzle-orm";
import type { z } from "zod";
import { z as validator } from "zod";

import { HttpError } from "./contracts";
import type { DocumentDatabase, ResourceRecord } from "./document-store";
import { createPermissionPolicy } from "./permissions";
import * as s from "./schema";
import { normalizeSearch } from "./search-input";
const link = validator
  .url()
  .max(2000)
  .refine((value) => /^https?:\/\//.test(value), "HTTP(S) URL required")
  .nullable()
  .optional();
export const resourceUpdate = validator.strictObject({
  description: validator.string().max(10_000).optional(),
  discord_url: link,
  expected_revision: validator.number().int().positive().optional(),
  icon_url: link,
  issues_url: link,
  license: validator.string().max(100).nullable().optional(),
  name: validator.string().trim().min(1).max(128).optional(),
  slug: validator
    .string()
    .regex(/^[a-z0-9-]{1,80}$/)
    .optional(),
  source_url: link,
  summary: validator.string().max(500).optional(),
  visibility: validator.enum(["public", "private", "unlisted"]).optional(),
  wiki_url: link,
});
export const tagsInput = validator.strictObject({
  tags: validator
    .array(
      validator
        .string()
        .trim()
        .min(1)
        .max(40)
        .regex(/^[^\p{C}<>]+$/u)
    )
    .max(20),
});
export const createResourceEditor = (db: DocumentDatabase) => {
  const policy = createPermissionPolicy(db);
  return {
    async tags(r: ResourceRecord, userId: string, tags: string[]) {
      await policy.requirePermission(r, userId, "resources.edit");
      if (new Set(tags).size !== tags.length) {
        throw new HttpError(400, "Duplicate tag");
      }
      const removal = db
        .delete(s.resourceTags)
        .where(eq(s.resourceTags.resource_id, r.id));
      await (tags.length
        ? db.batch([
            removal,
            db.insert(s.resourceTags).values(
              tags.map((tag) => ({
                game_id: r.game_id,
                resource_id: r.id,
                tag,
              }))
            ),
            db
              .update(s.resources)
              .set({ updated_at: new Date().toISOString() })
              .where(eq(s.resources.id, r.id)),
          ])
        : removal);
    },
    async update(
      r: ResourceRecord,
      userId: string,
      data: z.infer<typeof resourceUpdate>
    ) {
      await policy.requirePermission(r, userId, "resources.edit");
      const { expected_revision, ...changes } = data;
      const [row] = await db
        .update(s.resources)
        .set({
          ...changes,
          revision: r.revision + 1,
          search_text: normalizeSearch(
            `${changes.name ?? r.name} ${changes.summary ?? r.summary}`
          ),
          updated_at: new Date().toISOString(),
        })
        .where(
          and(
            eq(s.resources.id, r.id),
            eq(s.resources.revision, expected_revision ?? r.revision)
          )
        )
        .returning();
      if (!row) {
        throw new HttpError(409, "Resource changed; reload before retrying");
      }
      return row;
    },
  };
};
