import { and, eq, gt, sql } from "drizzle-orm";

import { HttpError } from "./contracts";
import type { DocumentDatabase } from "./document-store";
import { secretDigest } from "./passwords";
import * as s from "./schema";
import { roles } from "./teams";
export const createInvitationStore = (db: DocumentDatabase) => {
  const team = async (slug: string, userId: string) => {
    const [row] = await db
      .select()
      .from(s.owners)
      .where(and(eq(s.owners.handle, slug), eq(s.owners.type, "team")));
    if (!row) {
      throw new HttpError(404, "Team not found");
    }
    if (row.user_id !== userId) {
      throw new HttpError(403, "Team owner required");
    }
    return row;
  };
  const recipient = async (
    email: string | null | undefined,
    id: string | null | undefined
  ) => {
    const [row] = await db
      .select()
      .from(s.accounts)
      .where(
        email
          ? eq(s.accounts.email, email.toLowerCase())
          : eq(s.accounts.id, id ?? "")
      );
    if (!row || !row.is_active || row.credential_state !== "active") {
      throw new HttpError(
        400,
        "This local slice requires an existing active invitee account"
      );
    }
    if (email && !row.email_verified) {
      throw new HttpError(
        403,
        "Email invitations require the invitee's verified email"
      );
    }
    return row;
  };
  const byToken = async (token: string, userId: string) => {
    if (!/^[a-f0-9]{64}$/.test(token)) {
      throw new HttpError(404, "Invitation not found");
    }
    const [row] = await db
      .select()
      .from(s.teamInvitations)
      .where(eq(s.teamInvitations.token_digest, secretDigest(token)));
    if (!row) {
      throw new HttpError(404, "Invitation not found");
    }
    if (row.invitee_id !== userId) {
      throw new HttpError(403, "Invitation belongs to another account");
    }
    return row;
  };
  const teamByInvitation = async (teamId: string, inviterId: string) => {
    const [row] = await db
      .select()
      .from(s.owners)
      .where(and(eq(s.owners.id, teamId), eq(s.owners.user_id, inviterId)));
    if (!row) {
      throw new HttpError(409, "Inviter no longer controls this team");
    }
    return row;
  };
  const pending = async (token: string, userId: string) => {
    const row = await byToken(token, userId);
    if (row.status !== "pending") {
      throw new HttpError(409, "Invitation already consumed or cancelled");
    }
    if (row.expires_at <= Date.now()) {
      throw new HttpError(410, "Invitation expired");
    }
    await teamByInvitation(row.team_id, row.inviter_id);
    return row;
  };
  const accept = async (
    invitation: typeof s.teamInvitations.$inferSelect,
    userId: string
  ) => {
    const nonce = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const valid = and(
      eq(s.teamInvitations.id, invitation.id),
      eq(s.teamInvitations.status, "pending"),
      gt(s.teamInvitations.expires_at, Date.now()),
      sql`EXISTS(SELECT 1 FROM owners o JOIN accounts a ON a.id=o.user_id WHERE o.id=${invitation.team_id} AND o.user_id=${invitation.inviter_id} AND a.is_active=1)`
    );
    const results = await db.batch([
      db
        .update(s.teamInvitations)
        .set({
          consumption_key: nonce,
          status: "accepted",
          updated_at: timestamp,
        })
        .where(valid)
        .returning({ id: s.teamInvitations.id }),
      db
        .insert(s.teamMembers)
        .select(
          db
            .select({
              overrides: sql<string>`'[]'`.as("overrides"),
              owner_id: s.teamInvitations.team_id,
              permissions:
                sql<string>`${JSON.stringify(roles[invitation.role])}`.as(
                  "permissions"
                ),
              user_id: s.teamInvitations.invitee_id,
            })
            .from(s.teamInvitations)
            .where(
              and(
                eq(s.teamInvitations.id, invitation.id),
                eq(s.teamInvitations.invitee_id, userId),
                eq(s.teamInvitations.status, "accepted"),
                eq(s.teamInvitations.consumption_key, nonce)
              )
            )
        )
        .onConflictDoNothing(),
    ]);
    if (results[0].length !== 1) {
      throw new HttpError(409, "Invitation changed; no membership was granted");
    }
  };
  return { accept, byToken, pending, recipient, team };
};
