import { and, eq, notInArray, or, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

import { resources as r } from "./schema";
import type { SearchInput } from "./search-input";
import { normalizeSearch } from "./search-input";
const values = (items: string[]) =>
  sql.join(
    items.map((value) => sql`${value}`),
    sql`, `
  );
const direct = (
  table: "resource_categories" | "resource_tags",
  column: "slug" | "tag",
  include: string[],
  exclude: string[]
) => {
  const match = (items: string[]) =>
    sql`EXISTS(SELECT 1 FROM ${sql.raw(table)} x WHERE x.resource_id=${r.id} AND x.game_id=${r.game_id} AND x.${sql.raw(column)} IN (${values(items)}))`;
  return [
    include.length ? match(include) : undefined,
    exclude.length ? sql`NOT ${match(exclude)}` : undefined,
  ];
};
const versionMatch = (kind: string, items: string[]) =>
  kind === "game_versions"
    ? sql`EXISTS(SELECT 1 FROM version_game_versions x WHERE x.version_id=v.id AND x.game_id=v.game_id AND x.version IN (${values(items)}))`
    : sql`EXISTS(SELECT 1 FROM version_compatibility x WHERE x.version_id=v.id AND x.game_id=v.game_id AND x.kind=${kind} AND x.value IN (${values(items)}))`;
const versionFilters = (input: SearchInput) => {
  const groups = [
    { exclude: input.loaders_exclude, include: input.loaders, kind: "loader" },
    {
      exclude: input.server_types_exclude,
      include: input.server_types,
      kind: "server",
    },
    {
      exclude: input.shader_loaders_exclude,
      include: input.shader_loaders,
      kind: "shader",
    },
    {
      exclude: input.game_versions_exclude,
      include: input.game_versions,
      kind: "game_versions",
    },
  ];
  const scope = sql`v.resource_id=${r.id} AND v.game_id=${r.game_id} AND v.status='published'`;
  const include = groups
    .filter((group) => group.include.length)
    .map((group) => versionMatch(group.kind, group.include));
  const negative = groups
    .filter((group) => group.exclude.length)
    .map(
      (group) =>
        sql`NOT EXISTS(SELECT 1 FROM resource_versions v WHERE ${scope} AND ${versionMatch(group.kind, group.exclude)})`
    );
  return [
    ...negative,
    include.length
      ? sql`EXISTS(SELECT 1 FROM resource_versions v WHERE ${scope} AND ${and(...include)})`
      : undefined,
  ];
};
export const discoveryWhere = (input: SearchInput) =>
  and(
    eq(r.game_id, input.game_id),
    eq(r.resource_type, input.type),
    eq(r.status, "published"),
    eq(r.visibility, "public"),
    input.q
      ? sql`instr(${r.search_text},${normalizeSearch(input.q)})>0`
      : undefined,
    input.license ? eq(r.license, input.license) : undefined,
    input.license_exclude.length
      ? or(
          sql`${r.license} IS NULL`,
          notInArray(r.license, input.license_exclude)
        )
      : undefined,
    ...direct(
      "resource_categories",
      "slug",
      input.categories,
      input.categories_exclude
    ),
    ...direct("resource_tags", "tag", input.tags, input.tags_exclude),
    ...versionFilters(input)
  );
export const discoveryOrder = (input: SearchInput): SQL[] => {
  const direction = input.order === "asc" ? sql`ASC` : sql`DESC`;
  const columns = {
    downloads: r.downloads,
    followers: r.followers,
    newest: r.created_at,
    published: r.published_at,
    updated: r.updated_at,
  };
  const order =
    input.sort === "relevance"
      ? sql`CASE WHEN instr(${r.search_text},${normalizeSearch(input.q)})=1 THEN 2 ELSE 1 END`
      : columns[input.sort];
  return [
    sql`${order} ${direction}`,
    sql`${r.updated_at} ${direction}`,
    sql`${r.id} ASC`,
  ];
};
