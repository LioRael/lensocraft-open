import { and, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import { HttpError } from "./contracts";
import type { Resource } from "./resources";
import * as s from "./schema";
const publicResource = (r: Resource) =>
  r.status === "published" && r.visibility !== "private";
export const createPermissionPolicy = (db: DrizzleD1Database<typeof s>) => {
  const requireTeamMember = async (
    ownerId: string,
    userId: string,
    permission: string
  ) => {
    const [member] = await db
      .select()
      .from(s.teamMembers)
      .where(
        and(
          eq(s.teamMembers.owner_id, ownerId),
          eq(s.teamMembers.user_id, userId)
        )
      );
    if (
      !member ||
      member.overrides.includes(`-${permission}`) ||
      !(
        member.permissions.includes(permission) ||
        member.overrides.includes(`+${permission}`)
      )
    ) {
      throw new HttpError(403, "Team permission required");
    }
  };
  const requirePermission = async (
    resource: Pick<Resource, "owner_id">,
    userId: string,
    permission: string
  ) => {
    const [owner] = await db
      .select()
      .from(s.owners)
      .where(eq(s.owners.id, resource.owner_id));
    if (!owner) {
      throw new HttpError(404, "Owner not found");
    }
    if (owner.type === "user") {
      if (owner.id !== userId) {
        throw new HttpError(403, "Owner required");
      }
      return;
    }
    if (owner.user_id === userId) {
      return;
    }
    await requireTeamMember(owner.id, userId, permission);
  };
  const can = async (
    r: Pick<Resource, "owner_id">,
    userId: string | undefined,
    permission: string
  ) => {
    if (!userId) {
      return false;
    }
    try {
      await requirePermission(r, userId, permission);
      return true;
    } catch (error) {
      if (error instanceof HttpError && error.status === 403) {
        return false;
      }
      throw error;
    }
  };
  const canEdit = (r: Resource, userId?: string) =>
    can(r, userId, "resources.edit");
  const readResource = async (r: Resource, userId?: string) => {
    if (
      !publicResource(r) &&
      !(await canEdit(r, userId)) &&
      !(await can(r, userId, "docs.edit"))
    ) {
      throw new HttpError(404, "Resource not found");
    }
  };
  return { can, canEdit, readResource, requirePermission };
};
