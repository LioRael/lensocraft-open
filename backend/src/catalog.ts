import { and, asc, eq, gt } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import { HttpError } from "./contracts";
import * as s from "./schema";

export const createCatalogService = (db: DrizzleD1Database<typeof s>) => ({
  async categories(game: string, type: string) {
    if (!["minecraft", "hytale"].includes(game)) {
      throw new HttpError(400, "Unknown game");
    }
    const rows = await db
      .select()
      .from(s.categories)
      .where(
        and(
          eq(s.categories.game_id, game),
          eq(s.categories.resource_type, type)
        )
      )
      .orderBy(s.categories.slug);
    return rows.map((category) => ({
      ...category,
      id: `${category.game_id}:${category.resource_type}:${category.slug}`,
    }));
  },
  async sitemap(after: string) {
    const rows = await db
      .select({
        game_id: s.resources.game_id,
        handle: s.owners.handle,
        id: s.resources.id,
        slug: s.resources.slug,
        updated_at: s.resources.updated_at,
      })
      .from(s.resources)
      .innerJoin(s.owners, eq(s.resources.owner_id, s.owners.id))
      .where(
        and(
          eq(s.resources.status, "published"),
          eq(s.resources.visibility, "public"),
          gt(s.resources.id, after)
        )
      )
      .orderBy(asc(s.resources.id))
      .limit(500);
    return {
      items: rows,
      next_cursor: rows.length === 500 ? rows.at(-1)?.id : null,
    };
  },
});
