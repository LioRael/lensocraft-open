import { and, eq, or, inArray } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { z } from "zod";

import { HttpError } from "./contracts";
import * as s from "./schema";
import {
  requireTeamMember,
  teamCounts,
  teamMemberPage,
  teamResourcePage,
} from "./team-read";
export const teamInput = z.strictObject({
  description: z.string().max(2000).optional(),
  name: z.string().trim().min(1).max(80),
  slug: z.string().regex(/^[a-z0-9_-]{3,40}$/),
});
export const memberInput = z.strictObject({
  role: z.enum(["editor", "viewer"]),
  user_id: z.uuid(),
});
export const roles = {
  editor: [
    "docs.create",
    "docs.delete",
    "docs.edit",
    "resources.create",
    "resources.edit",
  ],
  viewer: [],
} satisfies Record<string, string[]>;
export const createTeamService = (db: DrizzleD1Database<typeof s>) => {
  const findTeam = async (slug: string) => {
    const [team] = await db
      .select()
      .from(s.owners)
      .where(and(eq(s.owners.handle, slug), eq(s.owners.type, "team")));
    if (!team) {
      throw new HttpError(404, "Team not found");
    }
    return team;
  };
  const requireOwner = async (slug: string, userId: string) => {
    const team = await findTeam(slug);
    if (team.user_id !== userId) {
      throw new HttpError(403, "Team owner required");
    }
    return team;
  };
  const present = async (team: typeof s.owners.$inferSelect) => {
    const [profile] = await db
      .select()
      .from(s.teamProfiles)
      .where(eq(s.teamProfiles.owner_id, team.id));
    return {
      created_at: profile?.created_at ?? "",
      description: profile?.description ?? null,
      id: team.id,
      name: team.name,
      slug: team.handle,
      updated_at: profile?.updated_at ?? "",
    };
  };
  return {
    async available(handle: string) {
      if (!/^[a-z0-9_-]{3,40}$/.test(handle)) {
        throw new HttpError(400, "Invalid handle");
      }
      const [row] = await db
        .select({ id: s.owners.id })
        .from(s.owners)
        .where(eq(s.owners.handle, handle));
      return { available: !row };
    },
    async create(userId: string, data: z.infer<typeof teamInput>) {
      const id = crypto.randomUUID();
      const timestamp = new Date().toISOString();
      await db.batch([
        db.insert(s.owners).values({
          handle: data.slug,
          id,
          name: data.name,
          type: "team",
          user_id: userId,
        }),
        db.insert(s.teamProfiles).values({
          created_at: timestamp,
          description: data.description,
          owner_id: id,
          updated_at: timestamp,
        }),
      ]);
      return present(await findTeam(data.slug));
    },
    async detail(slug: string, userId: string) {
      const team = await findTeam(slug);
      const [membership] = await db
        .select()
        .from(s.teamMembers)
        .where(
          and(
            eq(s.teamMembers.owner_id, team.id),
            eq(s.teamMembers.user_id, userId)
          )
        );
      const owner = team.user_id === userId;
      if (!owner && !membership) {
        throw new HttpError(403, "Team membership required");
      }
      return {
        ...(await present(team)),
        avatar_url: null,
        ...(await teamCounts(db, team, userId)),
        permissions: {
          can_delete: false,
          can_edit: owner,
          can_invite: owner,
          can_manage_members: owner,
          can_manage_roles: false,
          is_member: owner || Boolean(membership),
          is_owner: owner,
        },
      };
    },
    async members(
      slug: string,
      userId: string,
      params = new URLSearchParams()
    ) {
      const team = await findTeam(slug);
      await requireTeamMember(db, team, userId);
      return teamMemberPage(db, team, params);
    },
    async mine(userId: string) {
      const memberships = await db
        .select()
        .from(s.teamMembers)
        .where(eq(s.teamMembers.user_id, userId));
      const teams = await db
        .select()
        .from(s.owners)
        .where(
          and(
            eq(s.owners.type, "team"),
            or(
              eq(s.owners.user_id, userId),
              inArray(
                s.owners.id,
                memberships.map((member) => member.owner_id)
              )
            )
          )
        )
        .limit(100);
      return Promise.all(teams.map(present));
    },
    async removeMember(slug: string, userId: string, memberId: string) {
      const team = await requireOwner(slug, userId);
      if (team.user_id === memberId) {
        throw new HttpError(400, "Team owner cannot be removed");
      }
      await db.batch([
        db
          .delete(s.teamMembers)
          .where(
            and(
              eq(s.teamMembers.owner_id, team.id),
              eq(s.teamMembers.user_id, memberId)
            )
          ),
        db
          .update(s.teamInvitations)
          .set({ status: "cancelled" })
          .where(
            and(
              eq(s.teamInvitations.team_id, team.id),
              eq(s.teamInvitations.invitee_id, memberId),
              eq(s.teamInvitations.status, "pending")
            )
          ),
      ]);
      return { removed: true };
    },
    async resources(
      slug: string,
      userId: string,
      params = new URLSearchParams()
    ) {
      const team = await findTeam(slug);
      await requireTeamMember(db, team, userId);
      return teamResourcePage(db, team, userId, params);
    },
    async roles(slug: string, userId: string) {
      await requireOwner(slug, userId);
      return Object.entries(roles).map(([id, permissions]) => ({
        description: null,
        id,
        name: id,
        permissions,
      }));
    },
    async setMember(
      slug: string,
      userId: string,
      data: z.infer<typeof memberInput>
    ) {
      const team = await requireOwner(slug, userId);
      const [account] = await db
        .select()
        .from(s.accounts)
        .where(
          and(eq(s.accounts.id, data.user_id), eq(s.accounts.is_active, true))
        );
      if (!account || team.user_id === data.user_id) {
        throw new HttpError(
          400,
          "Select an active account other than the team owner"
        );
      }
      await db.batch([
        db
          .insert(s.teamMembers)
          .values({
            overrides: [],
            owner_id: team.id,
            permissions: roles[data.role],
            user_id: data.user_id,
          })
          .onConflictDoUpdate({
            set: { overrides: [], permissions: roles[data.role] },
            target: [s.teamMembers.owner_id, s.teamMembers.user_id],
          }),
        db
          .update(s.teamInvitations)
          .set({ status: "cancelled" })
          .where(
            and(
              eq(s.teamInvitations.team_id, team.id),
              eq(s.teamInvitations.invitee_id, data.user_id),
              eq(s.teamInvitations.status, "pending")
            )
          ),
      ]);
      return { updated: true };
    },
  };
};
