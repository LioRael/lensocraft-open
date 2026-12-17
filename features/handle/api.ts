import { api } from "@/lib/ky";

import type { HandleAvailabilityResponse } from "./types";

export const checkHandleAvailability = (
  handle: string
): Promise<HandleAvailabilityResponse> =>
  api.get(`handles/${handle}/available`).json<HandleAvailabilityResponse>();
