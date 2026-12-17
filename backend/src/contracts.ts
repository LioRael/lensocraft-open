import { z } from "zod";
export const resourceInput = z
  .object({
    description: z.string().max(10_000).optional(),
    game_id: z.enum(["minecraft", "hytale"]).default("minecraft"),
    license: z.string().max(100).optional(),
    name: z.string().trim().min(1).max(120),
    owner_id: z.string().min(1),
    owner_type: z.enum(["user", "team"]),
    resource_type: z.enum([
      "mod",
      "plugin",
      "map",
      "resourcepack",
      "shaderpack",
      "datapack",
      "modpack",
    ]),
    slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
    summary: z.string().max(500).default(""),
    visibility: z.enum(["public", "private", "unlisted"]).default("public"),
  })
  .refine(
    (data) =>
      data.game_id !== "hytale" ||
      !["datapack", "shaderpack"].includes(data.resource_type),
    "Minecraft-specific resource type"
  );
const list = z.array(z.string().min(1).max(80)).max(30).default([]);
export const versionInput = z.object({
  changelog: z.string().max(2000).nullable().optional(),
  featured: z.boolean().default(false),
  files: z
    .array(z.object({ file_id: z.string().uuid(), is_primary: z.boolean() }))
    .min(1)
    .max(8),
  game_versions: list,
  loaders: list,
  name: z.string().max(120).nullable().optional(),
  publish: z.literal(false).optional(),
  server_types: list,
  shader_loaders: list,
  version_number: z.string().trim().min(1).max(80),
  version_type: z.enum(["alpha", "beta", "release"]).default("release"),
});
export class HttpError extends Error {
  public readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
const jsonBody = (request: Request) => {
  if (!request.body) {
    throw new HttpError(400, "Body required");
  }
  let size = 0;
  const body = request.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        size += chunk.byteLength;
        if (size > 64 * 1024) {
          throw new HttpError(413, "JSON payload too large");
        }
        controller.enqueue(chunk);
      },
    })
  );
  return new Response(body).text();
};
export const input = async <T extends z.ZodType>(
  request: Request,
  schema: T
): Promise<z.output<T>> => {
  const text = await jsonBody(request);
  try {
    return schema.parse(JSON.parse(text));
  } catch {
    throw new HttpError(400, "Invalid input");
  }
};
