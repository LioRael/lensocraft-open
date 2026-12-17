import { count } from "drizzle-orm";

import { HttpError } from "./contracts";
import type { DocumentDatabase } from "./document-store";
import type { createResourceService } from "./resources";
import { resources } from "./schema";
import { discoveryWhere, discoveryOrder } from "./search-filters";
import type { SearchInput } from "./search-input";
import { searchInput } from "./search-input";
const filters = (input: SearchInput) => ({
  categories: { exclude: input.categories_exclude, include: input.categories },
  game_id: input.game_id,
  game_versions: {
    exclude: input.game_versions_exclude,
    include: input.game_versions,
  },
  license: input.license,
  license_exclude: input.license_exclude,
  loaders: { exclude: input.loaders_exclude, include: input.loaders },
  q: input.q,
  resource_type: input.type,
  server_types: {
    exclude: input.server_types_exclude,
    include: input.server_types,
  },
  shader_loaders: {
    exclude: input.shader_loaders_exclude,
    include: input.shader_loaders,
  },
  status: "published",
  tags: { exclude: input.tags_exclude, include: input.tags },
  visibility: "public",
});

export const createDiscoveryService = (
  db: DocumentDatabase,
  service: ReturnType<typeof createResourceService>
) => ({
  async explore(params: URLSearchParams) {
    const parsed = searchInput.safeParse(Object.fromEntries(params));
    if (!parsed.success) {
      throw new HttpError(400, "Invalid discovery filters");
    }
    const input = parsed.data;
    if (
      input.game_id === "hytale" &&
      ["datapack", "shaderpack"].includes(input.type)
    ) {
      throw new HttpError(400, "Minecraft-specific resource type");
    }
    const where = discoveryWhere(input);
    const [rows, totals] = await Promise.all([
      db
        .select()
        .from(resources)
        .where(where)
        .orderBy(...discoveryOrder(input))
        .limit(input.limit)
        .offset(input.offset),
      db.select({ total: count() }).from(resources).where(where),
    ]);
    const items = await Promise.all(
      rows.map((row) => service.presentResource(row))
    );
    return {
      filters: filters(input),
      items,
      limit: input.limit,
      offset: input.offset,
      order: input.order,
      sort: input.sort,
      total: totals[0].total,
    };
  },
});
