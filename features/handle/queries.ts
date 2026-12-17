import { queryOptions, useQuery } from "@tanstack/react-query";

import { checkHandleAvailability } from "./api";

export const handleKeys = {
  all: ["handles"] as const,
  availability: (handle: string) =>
    [...handleKeys.all, "availability", handle] as const,
};

export const handleAvailabilityOptions = (handle: string) =>
  queryOptions({
    enabled: handle.length > 0,
    queryFn: () => checkHandleAvailability(handle),
    queryKey: handleKeys.availability(handle),
    retry: false,
    staleTime: 30_000,
  });

export const useHandleAvailability = (handle: string, enabled = true) =>
  useQuery({
    ...handleAvailabilityOptions(handle),
    enabled: enabled && handle.length > 0,
  });
