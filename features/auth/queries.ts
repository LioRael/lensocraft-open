import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import { clientAuth } from "./api";

export const sessionOptions = queryOptions({
  queryFn: async () => await clientAuth(),
  queryKey: ["auth", "session"],
});

export const useSession = () => useSuspenseQuery(sessionOptions);
