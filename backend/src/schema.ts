import {
  integer,
  sqliteTable,
  text,
  primaryKey,
  unique,
} from "drizzle-orm/sqlite-core";
export { files } from "@lenso/storage/sqlite";
export const games = sqliteTable("games", {
  id: text().primaryKey(),
  name: text().notNull(),
});
export const gameVersions = sqliteTable(
  "game_versions",
  { game_id: text().notNull(), version: text().notNull() },
  (t) => [primaryKey({ columns: [t.game_id, t.version] })]
);
export const compatibility = sqliteTable(
  "compatibility",
  {
    game_id: text().notNull(),
    kind: text().notNull(),
    value: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.game_id, t.kind, t.value] })]
);
export const owners = sqliteTable("owners", {
  handle: text().notNull().unique(),
  id: text().primaryKey(),
  name: text().notNull(),
  type: text().$type<"user" | "team">().notNull(),
  user_id: text(),
});
export const teamMembers = sqliteTable(
  "team_members",
  {
    overrides: text({ mode: "json" }).$type<string[]>().notNull(),
    owner_id: text().notNull(),
    permissions: text({ mode: "json" }).$type<string[]>().notNull(),
    user_id: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner_id, t.user_id] })]
);
export const resources = sqliteTable(
  "resources",
  {
    created_at: text().notNull(),
    description: text(),
    discord_url: text(),
    downloads: integer().notNull().default(0),
    followers: integer().notNull().default(0),
    game_id: text().notNull(),
    icon_url: text(),
    id: text().primaryKey(),
    issues_url: text(),
    license: text(),
    name: text().notNull(),
    owner_id: text().notNull(),
    published_at: text(),
    resource_type: text().notNull(),
    revision: integer().notNull().default(1),
    search_text: text().notNull().default(""),
    slug: text().notNull(),
    source_url: text(),
    status: text().notNull(),
    summary: text().notNull(),
    updated_at: text().notNull(),
    visibility: text().notNull(),
    wiki_url: text(),
  },
  (t) => [unique().on(t.owner_id, t.slug)]
);
export const versions = sqliteTable(
  "resource_versions",
  {
    changelog: text(),
    created_at: text().notNull(),
    featured: integer({ mode: "boolean" }).notNull(),
    game_id: text().notNull(),
    id: text().primaryKey(),
    name: text(),
    published_at: text(),
    resource_id: text().notNull(),
    status: text().notNull(),
    updated_at: text().notNull(),
    version_number: text().notNull(),
    version_type: text().notNull(),
  },
  (t) => [unique().on(t.resource_id, t.version_number)]
);
export const versionGames = sqliteTable(
  "version_game_versions",
  {
    game_id: text().notNull(),
    version: text().notNull(),
    version_id: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.version_id, t.version] })]
);
export const versionCompatibility = sqliteTable(
  "version_compatibility",
  {
    game_id: text().notNull(),
    kind: text().notNull(),
    value: text().notNull(),
    version_id: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.version_id, t.kind, t.value] })]
);
export const uploads = sqliteTable("resource_uploads", {
  file_id: text().primaryKey(),
  hash_sha1: text().notNull(),
  hash_sha512: text().notNull(),
  resource_id: text().notNull(),
});
export const versionFiles = sqliteTable(
  "version_files",
  {
    file_id: text().notNull().unique(),
    is_primary: integer({ mode: "boolean" }).notNull(),
    resource_id: text().notNull(),
    version_id: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.version_id, t.file_id] })]
);

export { authSessions } from "@lenso/auth/drizzle/schema-sqlite";
export const accounts = sqliteTable("accounts", {
  created_at: text().notNull(),
  credential_state: text().notNull(),
  email: text().unique(),
  email_verified: integer({ mode: "boolean" }).notNull().default(false),
  id: text().primaryKey(),
  is_active: integer({ mode: "boolean" }).notNull(),
  password_hash: text(),
  password_salt: text(),
  password_scheme: text(),
  updated_at: text().notNull(),
});
export const accountClaims = sqliteTable("account_claims", {
  account_id: text().notNull(),
  consumed_at: integer(),
  expires_at: integer().notNull(),
  token_digest: text().primaryKey(),
});
export const externalIdentities = sqliteTable(
  "external_identities",
  {
    account_id: text().notNull(),
    source: text().notNull(),
    subject: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.source, t.subject] })]
);
export const importRuns = sqliteTable("local_import_runs", {
  applied_at: text().notNull(),
  digest: text().notNull(),
  id: text().primaryKey(),
});
export const accountAttempts = sqliteTable("account_attempts", {
  failures: integer().notNull(),
  key: text().primaryKey(),
  window_start: integer().notNull(),
});
export const teamProfiles = sqliteTable("team_profiles", {
  created_at: text().notNull(),
  description: text(),
  owner_id: text().primaryKey(),
  updated_at: text().notNull(),
});
export const categories = sqliteTable(
  "categories",
  {
    description: text().notNull(),
    game_id: text().notNull(),
    icon: text().notNull(),
    name: text().notNull(),
    resource_type: text().notNull(),
    slug: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.game_id, t.resource_type, t.slug] })]
);
export const resourceCategories = sqliteTable(
  "resource_categories",
  {
    game_id: text().notNull(),
    resource_id: text().notNull(),
    resource_type: text().notNull(),
    slug: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.resource_id, t.slug] })]
);

export const documentNodes = sqliteTable("document_nodes", {
  author_id: text().notNull(),
  content: text().notNull().default(""),
  content_html: text().notNull().default(""),
  created_at: text().notNull(),
  game_id: text().notNull(),
  id: text().primaryKey(),
  last_editor_id: text().notNull(),
  node_type: text().$type<"folder" | "regular" | "fixed">().notNull(),
  parent_folder_id: text(),
  position: integer().notNull().default(0),
  published_at: text(),
  resource_id: text().notNull(),
  revision: integer().notNull().default(1),
  slug: text().notNull(),
  status: text().notNull().default("draft"),
  title: text().notNull(),
  updated_at: text().notNull(),
});
export const resourceTags = sqliteTable(
  "resource_tags",
  {
    game_id: text().notNull(),
    resource_id: text().notNull(),
    tag: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.resource_id, t.tag] })]
);

export const teamInvitations = sqliteTable("team_invitations", {
  consumption_key: text(),
  created_at: text().notNull(),
  expires_at: integer().notNull(),
  id: text().primaryKey(),
  invitee_id: text().notNull(),
  inviter_id: text().notNull(),
  message: text(),
  role: text().$type<"editor" | "viewer">().notNull(),
  status: text().notNull(),
  team_id: text().notNull(),
  token_digest: text().notNull(),
  updated_at: text().notNull(),
});
export const localInvitationMail = sqliteTable("local_invitation_mail", {
  created_at: text().notNull(),
  html: text().notNull(),
  id: text().primaryKey(),
  invitation_id: text().notNull(),
  recipient_email: text().notNull(),
  recipient_id: text().notNull(),
  subject: text().notNull(),
  text: text().notNull(),
});
