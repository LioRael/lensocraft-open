export interface CreateTeamRequest {
  slug: string;
  name: string;
  description?: string;
}

export interface Team {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export type MyTeamsResponse =
  | Team[]
  | {
      items?: Team[];
      data?: Team[];
      total?: number;
      page?: number;
      page_size?: number;
    };

export interface MyTeamsResult {
  items: Team[];
  total?: number;
  page: number;
  pageSize: number;
}

export interface InviteMemberRequest {
  teamSlug: string;
  email?: string;
  userId?: string;
  roleId: string;
  message?: string;
}

export interface TeamRole {
  id: string;
  name: string;
  description: string | null;
  permissions: string[];
}

export interface InvitedMember {
  email: string;
  roleId: string;
  message?: string;
}

export interface TeamInvitation {
  id: string;
  team: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    avatar_url: string | null;
  };
  inviter: {
    id: string;
    name: string;
    email: string;
    avatar_url: string | null;
  };
  role: {
    id: string;
    name: string;
  };
  message: string | null;
  expires_at: string;
  created_at: string;
}

export interface AcceptInvitationRequest {
  token: string;
}

export interface DeclineInvitationRequest {
  token: string;
}

/* ---------------------------------------------------------------------------
 * Team Detail Types
 * --------------------------------------------------------------------------*/

export interface TeamPermission {
  can_edit: boolean;
  can_delete: boolean;
  can_invite: boolean;
  can_manage_members: boolean;
  can_manage_roles: boolean;
  is_owner: boolean;
  is_member: boolean;
}

export interface TeamDetail {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  member_count: number;
  resource_count: number;
  created_at: string;
  updated_at: string;
  permissions: TeamPermission | null;
}

export interface TeamMember {
  user_id: string;
  user: {
    id: string;
    name: string;
    handle: string;
    avatar_url: string | null;
  };
  role: {
    id: string;
    name: string;
  };
  joined_at: string;
}

export interface TeamMembersResponse {
  items: TeamMember[];
  total: number;
  page: number;
  page_size: number;
}

export interface TeamResource {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  icon_url: string | null;
  resource_type: string;
  downloads: number;
  followers: number;
}

export interface TeamResourcesResponse {
  items: TeamResource[];
  total: number;
  page: number;
  page_size: number;
}

export interface UpdateTeamRequest {
  name?: string;
  description?: string;
}
