import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  removeTeamMember,
  acceptInvitation,
  createTeam,
  declineInvitation,
  deleteTeam,
  getInvitation,
  getMyTeams,
  getTeam,
  getTeamMembers,
  getTeamResources,
  getTeamRoles,
  inviteTeamMember,
  updateTeam,
} from "./api";
import type {
  AcceptInvitationRequest,
  CreateTeamRequest,
  DeclineInvitationRequest,
  InviteMemberRequest,
  MyTeamsResult,
  TeamDetail,
  TeamInvitation,
  TeamMember,
  TeamResource,
  TeamRole,
  UpdateTeamRequest,
} from "./types";

export const teamKeys = {
  all: ["teams"] as const,
  detail: (slug: string) => [...teamKeys.all, slug] as const,
  invitation: (token: string) => ["invitation", token] as const,
  members: (slug: string, page: number, pageSize: number) =>
    [...teamKeys.all, slug, "members", page, pageSize] as const,
  myTeams: (page: number, pageSize: number) =>
    [...teamKeys.all, "my", page, pageSize] as const,
  resources: (slug: string, page: number, pageSize: number) =>
    [...teamKeys.all, slug, "resources", page, pageSize] as const,
  roles: (teamSlug: string) => [...teamKeys.all, teamSlug, "roles"] as const,
};

export const useCreateTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateTeamRequest) => createTeam(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useMyTeams = (
  page = 1,
  pageSize = 20,
  enabled = true
): MyTeamsResult & {
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
} => {
  const query = useQuery({
    enabled,
    queryFn: () => getMyTeams(page, pageSize),
    queryKey: teamKeys.myTeams(page, pageSize),
    staleTime: 60_000,
  });

  return {
    isError: query.isError,
    isFetching: query.isFetching,
    isLoading: query.isLoading,
    items: query.data?.items ?? [],
    page: query.data?.page ?? page,
    pageSize: query.data?.pageSize ?? pageSize,
    total: query.data?.total,
  };
};

export const useTeamRoles = (
  teamSlug: string,
  enabled = true
): {
  roles: TeamRole[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
} => {
  const query = useQuery({
    enabled,
    queryFn: () => getTeamRoles(teamSlug),
    queryKey: teamKeys.roles(teamSlug),
    staleTime: 300_000,
  });

  return {
    isError: query.isError,
    isFetching: query.isFetching,
    isLoading: query.isLoading,
    roles: query.data ?? [],
  };
};

export const useInviteTeamMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InviteMemberRequest) => inviteTeamMember(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...teamKeys.all, variables.teamSlug, "members"],
      });
    },
  });
};

export const useInvitation = (
  token: string,
  enabled = true
): {
  invitation: TeamInvitation | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
} => {
  const query = useQuery({
    enabled: enabled && !!token,
    queryFn: () => getInvitation(token),
    queryKey: teamKeys.invitation(token),
    retry: false,
  });

  return {
    error: query.error,
    invitation: query.data,
    isError: query.isError,
    isFetching: query.isFetching,
    isLoading: query.isLoading,
  };
};

export const useAcceptInvitation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AcceptInvitationRequest) => acceptInvitation(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
      queryClient.invalidateQueries({
        queryKey: teamKeys.invitation(variables.token),
      });
    },
  });
};

export const useDeclineInvitation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DeclineInvitationRequest) =>
      declineInvitation(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: teamKeys.invitation(variables.token),
      });
    },
  });
};

/* ---------------------------------------------------------------------------
 * Team Detail Hooks
 * --------------------------------------------------------------------------*/

export const useTeam = (
  slug: string,
  enabled = true
): {
  team: TeamDetail | undefined;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
} => {
  const query = useQuery({
    enabled: enabled && !!slug,
    queryFn: () => getTeam(slug),
    queryKey: teamKeys.detail(slug),
    staleTime: 60_000,
  });

  return {
    error: query.error,
    isError: query.isError,
    isFetching: query.isFetching,
    isLoading: query.isLoading,
    team: query.data,
  };
};

export const useTeamMembers = (
  slug: string,
  page = 1,
  pageSize = 20,
  enabled = true
): {
  members: TeamMember[];
  total: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
} => {
  const query = useQuery({
    enabled: enabled && !!slug,
    queryFn: () => getTeamMembers(slug, page, pageSize),
    queryKey: teamKeys.members(slug, page, pageSize),
    staleTime: 60_000,
  });

  return {
    isError: query.isError,
    isFetching: query.isFetching,
    isLoading: query.isLoading,
    members: query.data?.items ?? [],
    total: query.data?.total ?? 0,
  };
};

export const useTeamResources = (
  slug: string,
  page = 1,
  pageSize = 20,
  enabled = true
): {
  resources: TeamResource[];
  total: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
} => {
  const query = useQuery({
    enabled: enabled && !!slug,
    queryFn: () => getTeamResources(slug, page, pageSize),
    queryKey: teamKeys.resources(slug, page, pageSize),
    staleTime: 60_000,
  });

  return {
    isError: query.isError,
    isFetching: query.isFetching,
    isLoading: query.isLoading,
    resources: query.data?.items ?? [],
    total: query.data?.total ?? 0,
  };
};

export const useUpdateTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      slug,
      payload,
    }: {
      slug: string;
      payload: UpdateTeamRequest;
    }) => updateTeam(slug, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: teamKeys.detail(variables.slug),
      });
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useDeleteTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (slug: string) => deleteTeam(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};

export const useRemoveTeamMember = (slug: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => removeTeamMember(slug, userId),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
};
