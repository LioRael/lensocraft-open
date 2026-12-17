import { AuthError, createAuth, defineSource, realm } from "@lenso/auth";
import { d1SessionStore } from "@lenso/auth/drizzle/d1";
import { authCookie } from "@lenso/auth/http";
import { createAuthPlugin } from "@lenso/auth/plugin";
import { createManagedSessions } from "@lenso/auth/sessions";
import type { Plugin } from "@lenso/core/plugin";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type { z } from "zod";

import { createAccountService } from "./accounts";
import type { credentials } from "./accounts";
import type * as schema from "./schema";

export const SESSION_COOKIE = "__Host-lensocraft-session";
export const CSRF_COOKIE = "__Host-lensocraft-csrf";
export const sessionCredential = (request: Request) => {
  if (request.headers.has("authorization")) {
    throw new AuthError("UNAUTHORIZED");
  }
  try {
    return authCookie(request, SESSION_COOKIE);
  } catch {
    throw new AuthError("UNAUTHORIZED");
  }
};
const createIdentity = (db: DrizzleD1Database<typeof schema>) => {
  const accounts = createAccountService(db);
  const login = defineSource<z.infer<typeof credentials>>({
    realmId: "lensocraft",
    async verify(evidence) {
      const subjectId = await accounts.verify(evidence);
      return subjectId
        ? { kind: "user", status: "verified", subjectId }
        : { status: "rejected" };
    },
  });
  const sessions = createManagedSessions({
    lifetime: { absolute: 86_400_000, idle: 28_800_000, renewAfter: 3_600_000 },
    login,
    realmId: "lensocraft",
    store: d1SessionStore(db),
    subjectActive: accounts.isActive,
  });
  let profile: Awaited<ReturnType<typeof accounts.profile>> | undefined;
  const source = defineSource<Request>({
    realmId: "lensocraft",
    async verify(request, context) {
      const result = await sessions.source.verify(
        sessionCredential(request),
        context
      );
      if (result.status === "verified") {
        profile = await accounts.profile(result.subjectId);
      }
      return result;
    },
  });
  const auth = createAuth(realm("lensocraft", source));
  return {
    ...auth,
    accounts,
    async close() {
      await auth.close();
      await sessions.close();
    },
    profile: () => profile,
    sessions,
  };
};
export type Identity = ReturnType<typeof createIdentity>;
export const identityPlugin = (
  database: Plugin<DrizzleD1Database<typeof schema>>
) =>
  createAuthPlugin({
    id: "identity",
    requires: [database],
    setup: (context) => createIdentity(context.get(database)),
  });
