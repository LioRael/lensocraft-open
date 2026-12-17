import { Buffer } from "node:buffer";
import { randomBytes, timingSafeEqual } from "node:crypto";

import { authCookie } from "@lenso/auth/http";

import { activation, credentials, registration } from "./accounts";
import { CSRF_COOKIE, SESSION_COOKIE, sessionCredential } from "./auth";
import type { Identity } from "./auth";
import { HttpError, input } from "./contracts";

const cookie = (
  name: string,
  value: string,
  httpOnly = false,
  maxAge = 28_800
) =>
  `${name}=${value}; Path=/; Secure; SameSite=Strict; Max-Age=${maxAge}${httpOnly ? "; HttpOnly" : ""}`;
export const requireCsrf = (request: Request, frontendOrigin: string) => {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    return;
  }
  const origin = request.headers.get("origin");
  const token = request.headers.get("x-csrf-token") ?? "";
  const expected = authCookie(request, CSRF_COOKIE) ?? "";
  if (
    !origin ||
    ![frontendOrigin, new URL(request.url).origin].includes(origin) ||
    !/^[a-f0-9]{64}$/.test(token) ||
    token.length !== expected.length ||
    !timingSafeEqual(Buffer.from(token), Buffer.from(expected))
  ) {
    throw new HttpError(403, "CSRF validation failed");
  }
};
const issuedResponse = (
  session: Awaited<ReturnType<Identity["sessions"]["issue"]>>,
  user: unknown
) =>
  Response.json(
    { user },
    {
      headers: {
        "set-cookie": cookie(SESSION_COOKIE, session.credential, true),
      },
    }
  );
const registerResponse = async (request: Request, auth: Identity) => {
  const data = await input(request, registration);
  const user = await auth.accounts.register(data);
  const session = await auth.sessions.issue({
    identifier: data.username,
    password: data.password,
  });
  return issuedResponse(session, user);
};
const loginResponse = async (request: Request, auth: Identity) => {
  const session = await auth.sessions.issue(await input(request, credentials));
  const status = await auth.sessions.status(session.credential);
  return issuedResponse(session, await auth.accounts.profile(status.subjectId));
};
const logoutResponse = async (request: Request, auth: Identity) => {
  const credential = sessionCredential(request);
  if (credential) {
    await auth.sessions.revoke(credential);
  }
  return new Response(null, {
    headers: { "set-cookie": cookie(SESSION_COOKIE, "", true, 0) },
    status: 204,
  });
};
const handlers: Record<
  string,
  (request: Request, auth: Identity) => Promise<Response>
> = {
  "/auth/activate": async (request, auth) =>
    Response.json(
      await auth.accounts.activate(await input(request, activation))
    ),
  "/auth/login": loginResponse,
  "/auth/logout": logoutResponse,
  "/auth/register": registerResponse,
};
export const authResponse = (request: Request, auth: Identity) => {
  const path = new URL(request.url).pathname.replace(/^\/api\/v1(?=\/)/, "");
  if (path === "/auth/methods" && request.method === "GET") {
    return Response.json(
      { minimum_password_length: 12, password: true },
      {
        headers: {
          "set-cookie": cookie(
            CSRF_COOKIE,
            Buffer.from(randomBytes(32)).toString("hex")
          ),
        },
      }
    );
  }
  return request.method === "POST"
    ? handlers[path]?.(request, auth)
    : undefined;
};
