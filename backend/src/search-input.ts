import { z } from "zod";
export const normalizeSearch = (value: string) =>
  value.normalize("NFKC").toLowerCase();
const list = z
  .string()
  .max(2500)
  .optional()
  .transform((value) => (value ? value.split(",") : []))
  .pipe(z.array(z.string().min(1).max(80)).max(30));
const numeric = (fallback: number, max: number) =>
  z.coerce.number().int().min(0).max(max).default(fallback);
export const searchInput = z.object({
  categories: list,
  categories_exclude: list,
  game_id: z.enum(["minecraft", "hytale"]).default("minecraft"),
  game_versions: list,
  game_versions_exclude: list,
  license: z.string().max(100).optional(),
  license_exclude: list,
  limit: numeric(20, 100).refine((value) => value >= 1),
  loaders: list,
  loaders_exclude: list,
  offset: numeric(0, 10_000),
  order: z.enum(["asc", "desc"]).default("desc"),
  q: z.string().trim().max(200).default(""),
  server_types: list,
  server_types_exclude: list,
  shader_loaders: list,
  shader_loaders_exclude: list,
  sort: z
    .enum([
      "relevance",
      "newest",
      "updated",
      "published",
      "downloads",
      "followers",
    ])
    .default("relevance"),
  status: z.literal("published").default("published"),
  tags: list,
  tags_exclude: list,
  type: z.enum([
    "mod",
    "plugin",
    "modpack",
    "resourcepack",
    "shaderpack",
    "datapack",
    "map",
  ]),
  visibility: z.literal("public").default("public"),
});
export type SearchInput = z.infer<typeof searchInput>;
