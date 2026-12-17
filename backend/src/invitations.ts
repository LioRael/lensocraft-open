import { Buffer } from "node:buffer";
import { randomBytes } from "node:crypto";

import { and, eq, lte } from "drizzle-orm";
import type { z } from "zod";

import { HttpError } from "./contracts";
import type { DocumentDatabase } from "./document-store";
import type { invitationInput } from "./invitation-input";
import { createLocalInvitationMail, invitationEmail } from "./invitation-mail";
import { createInvitationStore } from "./invitation-store";
import { secretDigest } from "./passwords";
import * as s from "./schema";
export const createInvitationService = (
  db: DocumentDatabase,
  origin: string
) => {
  const store = createInvitationStore(db);
  const mail = createLocalInvitationMail(db);
  const present = async (invite: typeof s.teamInvitations.$inferSelect) => {
    const [team] = await db
      .select()
      .from(s.owners)
      .where(eq(s.owners.id, invite.team_id));
    const [inviter] = await db
      .select()
      .from(s.owners)
      .where(eq(s.owners.id, invite.inviter_id));
    return {
      created_at: invite.created_at,
      expires_at: new Date(invite.expires_at).toISOString(),
      id: invite.id,
      inviter: {
        avatar_url: null,
        email: "",
        id: inviter.id,
        name: inviter.name,
      },
      message: invite.message,
      role: { id: invite.role, name: invite.role },
      team: {
        avatar_url: null,
        description: null,
        id: team.id,
        name: team.name,
        slug: team.handle,
      },
    };
  };
  const persistInvitation = async (
    team: typeof s.owners.$inferSelect,
    recipient: typeof s.accounts.$inferSelect,
    userId: string,
    data: z.infer<typeof invitationInput>
  ) => {
    const token = Buffer.from(randomBytes(32)).toString("hex");
    const id = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    await db.batch([
      db.insert(s.teamInvitations).values({
        created_at: timestamp,
        expires_at: Date.now() + 7 * 86_400_000,
        id,
        invitee_id: recipient.id,
        inviter_id: userId,
        message: data.message,
        role: data.role_id,
        status: "pending",
        team_id: team.id,
        token_digest: secretDigest(token),
        updated_at: timestamp,
      }),
      mail.capture(
        id,
        recipient.id,
        invitationEmail(
          recipient.email ?? "",
          team.name,
          `${origin}/invitations/${token}`
        )
      ),
    ]);
    return { delivery: "local", id, status: "pending" };
  };
  return {
    async accept(token: string, userId: string) {
      await store.accept(await store.pending(token, userId), userId);
      return { accepted: true };
    },
    async cancel(slug: string, id: string, userId: string) {
      const team = await store.team(slug, userId);
      const rows = await db
        .update(s.teamInvitations)
        .set({ status: "cancelled", updated_at: new Date().toISOString() })
        .where(
          and(
            eq(s.teamInvitations.id, id),
            eq(s.teamInvitations.team_id, team.id),
            eq(s.teamInvitations.status, "pending")
          )
        )
        .returning({ id: s.teamInvitations.id });
      if (!rows.length) {
        throw new HttpError(409, "Pending invitation not found for this team");
      }
      return { cancelled: true };
    },
    async create(
      slug: string,
      userId: string,
      data: z.infer<typeof invitationInput>
    ) {
      const team = await store.team(slug, userId);
      const recipient = await store.recipient(data.email, data.user_id);
      const [member] = await db
        .select()
        .from(s.teamMembers)
        .where(
          and(
            eq(s.teamMembers.owner_id, team.id),
            eq(s.teamMembers.user_id, recipient.id)
          )
        );
      if (member || recipient.id === userId) {
        throw new HttpError(409, "Account already belongs to this team");
      }
      await db
        .update(s.teamInvitations)
        .set({ status: "expired" })
        .where(
          and(
            eq(s.teamInvitations.team_id, team.id),
            eq(s.teamInvitations.status, "pending"),
            lte(s.teamInvitations.expires_at, Date.now())
          )
        );
      return persistInvitation(team, recipient, userId, data);
    },
    async decline(token: string, userId: string) {
      const invite = await store.pending(token, userId);
      const rows = await db
        .update(s.teamInvitations)
        .set({ status: "declined", updated_at: new Date().toISOString() })
        .where(
          and(
            eq(s.teamInvitations.id, invite.id),
            eq(s.teamInvitations.status, "pending")
          )
        )
        .returning({ id: s.teamInvitations.id });
      if (!rows.length) {
        throw new HttpError(409, "Invitation changed");
      }
      return { declined: true };
    },
    async get(token: string, userId: string) {
      return present(await store.pending(token, userId));
    },
    inbox: mail.inbox,
  };
};
