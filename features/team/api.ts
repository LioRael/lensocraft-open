import { api, base } from "@/lib/ky";

import type {
  AcceptInvitationRequest,
  CreateTeamRequest,
  DeclineInvitationRequest,
  InviteMemberRequest,
  MyTeamsResponse,
  MyTeamsResult,
  Team,
  TeamDetail,
  TeamInvitation,
  TeamMembersResponse,
  TeamResourcesResponse,
  TeamRole,
  UpdateTeamRequest,
} from "./types";

export const createTeam = (payload: CreateTeamRequest): Promise<Team> =>
  api
    .post("teams", {
      json: payload,
    })
    .json<Team>();

const normalizeMyTeamsResponse = (data: MyTeamsResponse): MyTeamsResult => {
  if (Array.isArray(data)) {
    return {
      items: data,
      page: 1,
      pageSize: data.length,
      total: data.length,
    };
  }

  const items = data.items ?? data.data ?? [];

  return {
    items,
    page: data.page ?? 1,
    pageSize: data.page_size ?? items.length,
    total: data.total,
  };
};

export const getMyTeams = async (
  page = 1,
  pageSize = 20
): Promise<MyTeamsResult> => {
  const response = await api.get("users/me/teams", {
    searchParams: {
      page: page.toString(),
      page_size: pageSize.toString(),
    },
  });

  const data = await response.json<MyTeamsResponse>();

  return normalizeMyTeamsResponse(data);
};

export const getTeamRoles = (teamSlug: string): Promise<TeamRole[]> =>
  api.get(`teams/${teamSlug}/roles`).json<TeamRole[]>();

export const inviteTeamMember = async (
  payload: InviteMemberRequest
): Promise<void> => {
  const { teamSlug, ...body } = payload;
  await api.post(`teams/${teamSlug}/members/invite`, {
    json: {
      email: body.email ?? null,
      message: body.message ?? null,
      role_id: body.roleId,
      user_id: body.userId ?? null,
    },
  });
};

export const getInvitation = (token: string): Promise<TeamInvitation> =>
  api.get(`invitations/${token}`).json<TeamInvitation>();

export const acceptInvitation = async (
  payload: AcceptInvitationRequest
): Promise<void> => {
  await api.post(`invitations/${payload.token}/accept`);
};

export const declineInvitation = async (
  payload: DeclineInvitationRequest
): Promise<void> => {
  await api.post(`invitations/${payload.token}/decline`);
};

/* ---------------------------------------------------------------------------
 * Team Detail APIs
 * --------------------------------------------------------------------------*/

export const getTeam = (slug: string): Promise<TeamDetail> =>
  api.get(`teams/${slug}`).json<TeamDetail>();

export const getTeamMembers = (
  slug: string,
  page = 1,
  pageSize = 20
): Promise<TeamMembersResponse> =>
  api
    .get(`teams/${slug}/members`, {
      searchParams: {
        page: page.toString(),
        page_size: pageSize.toString(),
      },
    })
    .json<TeamMembersResponse>();

export const getTeamResources = (
  slug: string,
  page = 1,
  pageSize = 20
): Promise<TeamResourcesResponse> =>
  api
    .get(`teams/${slug}/resources`, {
      searchParams: {
        page: page.toString(),
        page_size: pageSize.toString(),
      },
    })
    .json<TeamResourcesResponse>();

export const updateTeam = (
  slug: string,
  payload: UpdateTeamRequest
): Promise<TeamDetail> =>
  api
    .patch(`teams/${slug}`, {
      json: payload,
    })
    .json<TeamDetail>();

export const deleteTeam = async (slug: string): Promise<void> => {
  await api.delete(`teams/${slug}`);
};

/* ---------------------------------------------------------------------------
 * Server-side APIs (for RSC)
 * --------------------------------------------------------------------------*/

export const getTeamServer = (
  slug: string,
  cookie?: string | null
): Promise<TeamDetail> =>
  base
    .get(`teams/${slug}`, {
      headers: cookie ? { Cookie: cookie } : undefined,
    })
    .json<TeamDetail>();

export const removeTeamMember = async (slug: string, userId: string) => {
  await api.delete(`teams/${slug}/members/${userId}`);
};
