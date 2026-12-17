import { Buffer } from "node:buffer";
import { randomBytes } from "node:crypto";

import { eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { HttpError } from "./contracts";
import { secretDigest } from "./passwords";
import * as s from "./schema";
import { roles } from "./teams";

const identity = z.strictObject({
  email: z
    .email()
    .refine(
      (value) => value.toLowerCase().endsWith(".test"),
      "Synthetic email must use .test"
    ),
  id: z.uuid(),
  source_subject: z.string().min(1).max(200),
  username: z.string().regex(/^[a-z0-9_-]{3,40}$/),
});
const teamSchema = z.strictObject({
  id: z.uuid(),
  members: z
    .array(
      z.strictObject({ role: z.enum(["editor", "viewer"]), user_id: z.uuid() })
    )
    .max(100),
  name: z.string().min(1).max(80),
  owner_id: z.uuid(),
  slug: z.string().regex(/^[a-z0-9_-]{3,40}$/),
});
export const syntheticManifest = z
  .strictObject({
    game_versions: z
      .array(
        z.strictObject({
          game_id: z.enum(["minecraft", "hytale"]),
          version: z.string().regex(/^synthetic-[a-z0-9.-]{1,60}$/),
        })
      )
      .max(20),
    id: z.string().regex(/^[a-z0-9-]{1,80}$/),
    source: z.literal("authrs-synthetic"),
    synthetic: z.literal(true),
    teams: z.array(teamSchema).max(30),
    users: z.array(identity).min(1).max(100),
  })
  .superRefine((data, ctx) => {
    const users = new Set(data.users.map((user) => user.id));
    if (
      users.size !== data.users.length ||
      data.teams.some(
        (value) =>
          !users.has(value.owner_id) ||
          value.members.some(
            (member) =>
              !users.has(member.user_id) || member.user_id === value.owner_id
          )
      )
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Invalid synthetic identity relationships",
      });
    }
  });
const accountRows = (
  data: z.infer<typeof syntheticManifest>,
  timestamp: string
) =>
  data.users.map((user) => ({
    created_at: timestamp,
    credential_state: "activation_required",
    email: user.email.toLowerCase(),
    email_verified: true,
    id: user.id,
    is_active: true,
    updated_at: timestamp,
  }));
const importStatements = (
  db: DrizzleD1Database<typeof s>,
  data: z.infer<typeof syntheticManifest>,
  claims: { account_id: string; token_digest: string; expires_at: number }[],
  digest: string
): [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]] => {
  const timestamp = new Date().toISOString();
  return [
    db.insert(s.owners).values(
      data.users.map((user) => ({
        handle: user.username,
        id: user.id,
        name: user.username,
        type: "user" as const,
      }))
    ),
    db.insert(s.accounts).values(accountRows(data, timestamp)),
    db.insert(s.externalIdentities).values(
      data.users.map((user) => ({
        account_id: user.id,
        source: data.source,
        subject: user.source_subject,
      }))
    ),
    db.insert(s.accountClaims).values(claims),
    db
      .insert(s.importRuns)
      .values({ applied_at: timestamp, digest, id: data.id }),
  ];
};
const teamStatements = (
  db: DrizzleD1Database<typeof s>,
  data: z.infer<typeof syntheticManifest>
) =>
  data.teams.flatMap((team) => {
    const statements = [
      db.insert(s.owners).values({
        handle: team.slug,
        id: team.id,
        name: team.name,
        type: "team",
        user_id: team.owner_id,
      }),
    ];
    const memberships = team.members.map((member) => ({
      overrides: [],
      owner_id: team.id,
      permissions: roles[member.role],
      user_id: member.user_id,
    }));
    return memberships.length
      ? [...statements, db.insert(s.teamMembers).values(memberships)]
      : statements;
  });
const applyImport = async (
  db: DrizzleD1Database<typeof s>,
  data: z.infer<typeof syntheticManifest>,
  digest: string
) => {
  const tickets = data.users.map((user) => ({
    account_id: user.id,
    token: Buffer.from(randomBytes(32)).toString("hex"),
  }));
  const claims = tickets.map((ticket) => ({
    account_id: ticket.account_id,
    expires_at: Date.now() + 3_600_000,
    token_digest: secretDigest(ticket.token),
  }));
  const statements: [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]] = [
    ...importStatements(db, data, claims, digest),
    ...teamStatements(db, data),
  ];
  if (data.game_versions.length) {
    statements.push(db.insert(s.gameVersions).values(data.game_versions));
  }
  await db.batch(statements);
  return { already_applied: false, tickets };
};

// Deliberately no HTTP route. Local CLI and synthetic test fixtures only.
export const importSyntheticIdentities = async (
  db: DrizzleD1Database<typeof s>,
  raw: unknown
) => {
  const data = syntheticManifest.parse(raw);
  const digest = secretDigest(JSON.stringify(data));
  const [previous] = await db
    .select()
    .from(s.importRuns)
    .where(eq(s.importRuns.id, data.id));
  if (previous) {
    if (previous.digest !== digest) {
      throw new HttpError(409, "Import ID already has a different manifest");
    }
    return { already_applied: true, tickets: [] };
  }
  return applyImport(db, data, digest);
};
