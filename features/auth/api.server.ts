import "server-only";
import { HTTPError } from "ky";
import { cache } from "react";

import { base } from "@/lib/ky";

import type { MeResponse } from "./types";

/**
 * Fetch user info from the API.
 */
const fetchMe = async (cookie: string): Promise<MeResponse> => {
  const response = await base.get("auth/me", {
    headers: { Cookie: cookie },
  });
  return (await response.json()) as MeResponse;
};

/**
 * Server-side auth function for React Server Components.
 * Forwards cookies from the incoming request to the backend API.
 *
 * Note: Token refresh is handled by proxy.ts before RSC runs.
 */
const serverAuth = async (
  requestHeaders: Headers
): Promise<MeResponse | null> => {
  const cookie = requestHeaders.get("cookie");
  if (!cookie) {
    return null;
  }

  try {
    return await fetchMe(cookie);
  } catch (error) {
    if (error instanceof HTTPError) {
      // 401 = not authenticated, other errors = server issue
      return null;
    }
    throw error;
  }
};

/**
 * Cached server-side auth for RSC.
 * Use this in Server Components to get the current user session.
 */
export const auth = cache(serverAuth);
