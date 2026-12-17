import { and, eq, count } from "drizzle-orm";
import { z } from "zod";

import { HttpError } from "./contracts";
import type { DocumentDatabase } from "./document-store";
import { createPermissionPolicy } from "./permissions";
import * as s from "./schema";
type Team = typeof s.owners.$inferSelect;
const pageInput = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
});
const page = (params: URLSearchParams) => {
  const data = pageInput.safeParse(Object.fromEntries(params));
  if (!data.success) {
    throw new HttpError(400, "Invalid team page");
  }
  return data.data;
};
export const requireTeamMember = async (
  db: DocumentDatabase,
  team: Team,
  userId: string
) => {
  const [member] = await db
    .select()
    .from(s.teamMembers)
    .where(
      and(
        eq(s.teamMembers.owner_id, team.id),
        eq(s.teamMembers.user_id, userId)
      )
    );
  if (team.user_id !== userId && !member) {
    throw new HttpError(403, "Team membership required");
  }
};
const resourceScope = async (
  db: DocumentDatabase,
  team: Team,
  userId: string
) =>
  and(
    eq(s.resources.owner_id, team.id),
    (await createPermissionPolicy(db).can(
      { owner_id: team.id },
      userId,
      "resources.edit"
    ))
      ? undefined
      : and(
          eq(s.resources.status, "published"),
          eq(s.resources.visibility, "public")
        )
  );
export const teamCounts = async (
  db: DocumentDatabase,
  team: Team,
  userId: string
) => {
  const where = await resourceScope(db, team, userId);
  const [members, resources] = await Promise.all([
    db
      .select({ total: count() })
      .from(s.teamMembers)
      .where(eq(s.teamMembers.owner_id, team.id)),
    db.select({ total: count() }).from(s.resources).where(where),
  ]);
  return {
    member_count: members[0].total + 1,
    resource_count: resources[0].total,
  };
};
export const teamResourcePage = async (
  db: DocumentDatabase,
  team: Team,
  userId: string,
  params: URLSearchParams
) => {
  const pagination = page(params);
  const where = await resourceScope(db, team, userId);
  const [items, totals] = await Promise.all([
    db
      .select()
      .from(s.resources)
      .where(where)
      .orderBy(s.resources.id)
      .limit(pagination.page_size)
      .offset((pagination.page - 1) * pagination.page_size),
    db.select({ total: count() }).from(s.resources).where(where),
  ]);
  return { ...pagination, items, total: totals[0].total };
};
const member = (user: typeof s.owners.$inferSelect, role: string) => ({
  joined_at: "",
  role: { id: role, name: role },
  user: { avatar_url: null, handle: user.handle, id: user.id, name: user.name },
  user_id: user.id,
});
export const teamMemberPage = async (
  db: DocumentDatabase,
  team: Team,
  params: URLSearchParams
) => {
  const pagination = page(params);
  const offset = (pagination.page - 1) * pagination.page_size;
  const [owner] = await db
    .select()
    .from(s.owners)
    .where(eq(s.owners.id, team.user_id ?? ""));
  const [rows, totals] = await Promise.all([
    db
      .select({ member: s.teamMembers, user: s.owners })
      .from(s.teamMembers)
      .innerJoin(s.owners, eq(s.teamMembers.user_id, s.owners.id))
      .where(eq(s.teamMembers.owner_id, team.id))
      .orderBy(s.teamMembers.user_id)
      .limit(pagination.page_size - (offset === 0 ? 1 : 0))
      .offset(Math.max(0, offset - 1)),
    db
      .select({ total: count() })
      .from(s.teamMembers)
      .where(eq(s.teamMembers.owner_id, team.id)),
  ]);
  const items = rows.map((row) =>
    member(
      row.user,
      row.member.permissions.includes("resources.edit") ? "editor" : "viewer"
    )
  );
  return {
    ...pagination,
    items: offset === 0 ? [member(owner, "owner"), ...items] : items,
    total: totals[0].total + 1,
  };
};
