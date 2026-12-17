import type { MutationOptions } from "@tanstack/react-query";

import { createTeam } from "./api";
import type { CreateTeamRequest, Team } from "./types";

export const createTeamMutationOptions: MutationOptions<
  Team,
  Error,
  CreateTeamRequest
> = {
  mutationFn: createTeam,
};
