import { z } from "zod";
export const fixedKinds = [
  "overview",
  "changelog",
  "api_reference",
  "faq",
] as const;
export const docStatus = z.enum(["draft", "published", "archived"]);
const slug = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,99}$/);
const title = z.string().trim().min(1).max(255);
const position = z.number().int().min(0).max(1_000_000);
const parent = z.uuid().nullable();
const expected_revision = z.number().int().positive().optional();
export const fixedUpdate = z.strictObject({
  content: z.string().max(50_000).optional(),
  expected_revision,
  status: docStatus.optional(),
});
export const docCreate = z.strictObject({
  content: z.string().max(50_000),
  folder_id: parent.optional(),
  slug,
  status: docStatus.default("draft"),
  title,
});
export const docUpdate = z.strictObject({
  content: z.string().max(50_000).optional(),
  expected_revision,
  folder_id: parent.optional(),
  position: position.optional(),
  slug: slug.optional(),
  status: docStatus.optional(),
  title: title.optional(),
});
export const folderCreate = z.strictObject({
  parent_folder_id: parent.optional(),
  slug,
  title,
});
export const folderUpdate = z.strictObject({
  expected_revision,
  parent_folder_id: parent.optional(),
  position: position.optional(),
  slug: slug.optional(),
  title: title.optional(),
});
