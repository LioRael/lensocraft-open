import { audience, AuthError } from "@lenso/auth";
import { StorageError } from "@lenso/storage";
import { z } from "zod";

import type { Identity } from "./auth";
import { authResponse, requireCsrf } from "./auth-http";
import type { createCatalogService } from "./catalog";
import { HttpError, input, resourceInput, versionInput } from "./contracts";
import type { createDiscoveryService } from "./discovery";
import {
  docCreate,
  docUpdate,
  fixedUpdate,
  folderCreate,
  folderUpdate,
} from "./document-input";
import type { createDocumentService } from "./documents";
import type { createFolderService } from "./folders";
import { invitationInput } from "./invitation-input";
import { requireLocalMail } from "./invitation-mail";
import type { createInvitationService } from "./invitations";
import { resourceUpdate, tagsInput } from "./resource-edit";
import type { createResourceEditor } from "./resource-edit";
import type { createResourceService } from "./resources";
import { teamInput, memberInput } from "./teams";
import type { createTeamService } from "./teams";

interface Support {
  discovery: ReturnType<typeof createDiscoveryService>;
  invitations: ReturnType<typeof createInvitationService>;
  mailMode: string;
  documents: ReturnType<typeof createDocumentService>;
  folders: ReturnType<typeof createFolderService>;
  editor: ReturnType<typeof createResourceEditor>;
  uploadMaxBytes: number;
  teams: ReturnType<typeof createTeamService>;
  catalog: ReturnType<typeof createCatalogService>;
}
type Service = ReturnType<typeof createResourceService>;
type Resource = Awaited<ReturnType<Service["findResource"]>>;
interface RequestContext {
  support: Support;
  actor: () => Promise<string>;
  auth: Identity;
  optionalActor: () => Promise<string | undefined>;
  request: Request;
  service: Service;
  signal: AbortSignal;
  url: URL;
}
interface ResourceContext extends RequestContext {
  resource: Resource;
}
interface Route {
  handle: (
    context: RequestContext,
    match: RegExpExecArray
  ) => Promise<Response> | Response;
  method: string;
  pattern: RegExp;
}
const json = (value: unknown, status = 200) => Response.json(value, { status });
const withResource =
  (
    handle: (
      context: ResourceContext,
      match: RegExpExecArray
    ) => Promise<Response>
  ) =>
  async (context: RequestContext, match: RegExpExecArray) =>
    handle(
      {
        ...context,
        resource: await context.service.findResource(match[1], match[2]),
      },
      match
    );
const routes: Route[] = [
  {
    handle: async (c) =>
      json(await c.support.discovery.explore(c.url.searchParams)),
    method: "GET",
    pattern: /^\/resources\/explore$/,
  },
  {
    handle: async (c, m) => {
      requireLocalMail(c.request, c.support.mailMode);
      return json(
        await c.support.invitations.create(
          m[1],
          await c.actor(),
          await input(c.request, invitationInput)
        ),
        201
      );
    },
    method: "POST",
    pattern: /^\/teams\/([^/]+)\/members\/invite$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.invitations.get(m[1], await c.actor())),
    method: "GET",
    pattern: /^\/invitations\/([^/]+)$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.invitations.accept(m[1], await c.actor())),
    method: "POST",
    pattern: /^\/invitations\/([^/]+)\/accept$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.invitations.decline(m[1], await c.actor())),
    method: "POST",
    pattern: /^\/invitations\/([^/]+)\/decline$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.invitations.cancel(m[1], m[2], await c.actor())),
    method: "DELETE",
    pattern: /^\/teams\/([^/]+)\/invitations\/([^/]+)$/,
  },
  {
    handle: async (c) => {
      requireLocalMail(c.request, c.support.mailMode);
      return json(await c.support.invitations.inbox(await c.actor()));
    },
    method: "GET",
    pattern: /^\/local\/mail$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.teams.resources(
          m[1],
          await c.actor(),
          c.url.searchParams
        )
      ),
    method: "GET",
    pattern: /^\/teams\/([^/]+)\/resources$/,
  },

  {
    handle: async (c, m) =>
      json(
        await c.support.documents.overview(
          m[1],
          await c.optionalActor(),
          c.url.searchParams.get("include_drafts") === "true"
        )
      ),
    method: "GET",
    pattern: /^\/resources\/([^/]+)\/docs$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.documents.create(
          m[1],
          await c.actor(),
          await input(c.request, docCreate)
        ),
        201
      ),
    method: "POST",
    pattern: /^\/resources\/([^/]+)\/docs$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.documents.get(m[1], m[2], await c.optionalActor())),
    method: "GET",
    pattern: /^\/resources\/([^/]+)\/docs\/(.+)$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.documents.update(
          m[1],
          m[2],
          await c.actor(),
          await input(c.request, docUpdate)
        )
      ),
    method: "PUT",
    pattern: /^\/resources\/([^/]+)\/docs\/(.+)$/,
  },
  {
    handle: async (c, m) => {
      await c.support.documents.remove(m[1], m[2], await c.actor());
      return new Response(null, { status: 204 });
    },
    method: "DELETE",
    pattern: /^\/resources\/([^/]+)\/docs\/(.+)$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.documents.fixed(m[1], m[2], await c.optionalActor())
      ),
    method: "GET",
    pattern: /^\/resources\/([^/]+)\/fixed-docs\/([^/]+)$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.documents.update(
          m[1],
          m[2],
          await c.actor(),
          await input(c.request, fixedUpdate)
        )
      ),
    method: "PUT",
    pattern: /^\/resources\/([^/]+)\/fixed-docs\/([^/]+)$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.folders.create(
          m[1],
          await c.actor(),
          await input(c.request, folderCreate)
        ),
        201
      ),
    method: "POST",
    pattern: /^\/resources\/([^/]+)\/folders$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.folders.update(
          m[1],
          await c.actor(),
          await input(c.request, folderUpdate)
        )
      ),
    method: "PUT",
    pattern: /^\/folders\/([^/]+)$/,
  },
  {
    handle: async (c, m) => {
      await c.support.folders.remove(m[1], await c.actor());
      return new Response(null, { status: 204 });
    },
    method: "DELETE",
    pattern: /^\/folders\/([^/]+)$/,
  },
  {
    handle: withResource(async (c) =>
      json(
        await c.service.presentResource(
          await c.support.editor.update(
            c.resource,
            await c.actor(),
            await input(c.request, resourceUpdate)
          ),
          await c.actor()
        )
      )
    ),
    method: "PATCH",
    pattern: /^\/resources\/([^/]+)\/([^/]+)$/,
  },
  {
    handle: withResource(async (c) => {
      const data = await input(c.request, tagsInput);
      await c.support.editor.tags(c.resource, await c.actor(), data.tags);
      return json(await c.service.presentResource(c.resource, await c.actor()));
    }),
    method: "PATCH",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/tags$/,
  },

  {
    handle: async (c, m) => json(await c.support.teams.available(m[1])),
    method: "GET",
    pattern: /^\/handles\/([^/]+)\/available$/,
  },
  {
    handle: (c) => json({ upload_max_bytes: c.support.uploadMaxBytes }),
    method: "GET",
    pattern: /^\/limits$/,
  },
  {
    handle: async (c) => json(await c.support.teams.mine(await c.actor())),
    method: "GET",
    pattern: /^\/users\/me\/teams$/,
  },
  {
    handle: async (c) =>
      json(
        await c.support.teams.create(
          await c.actor(),
          await input(c.request, teamInput)
        ),
        201
      ),
    method: "POST",
    pattern: /^\/teams$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.teams.detail(m[1], await c.actor())),
    method: "GET",
    pattern: /^\/teams\/([^/]+)$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.teams.roles(m[1], await c.actor())),
    method: "GET",
    pattern: /^\/teams\/([^/]+)\/roles$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.teams.members(m[1], await c.actor(), c.url.searchParams)
      ),
    method: "GET",
    pattern: /^\/teams\/([^/]+)\/members$/,
  },
  {
    handle: async (c, m) =>
      json(
        await c.support.teams.setMember(
          m[1],
          await c.actor(),
          await input(c.request, memberInput)
        )
      ),
    method: "PUT",
    pattern: /^\/teams\/([^/]+)\/members$/,
  },
  {
    handle: async (c, m) =>
      json(await c.support.teams.removeMember(m[1], await c.actor(), m[2])),
    method: "DELETE",
    pattern: /^\/teams\/([^/]+)\/members\/([^/]+)$/,
  },
  {
    handle: async (c) =>
      json(
        await c.support.catalog.categories(
          c.url.searchParams.get("game_id") ?? "minecraft",
          c.url.searchParams.get("resource_type") ?? "mod"
        )
      ),
    method: "GET",
    pattern: /^\/categories$/,
  },
  {
    handle: async (c) =>
      json(
        await c.support.catalog.sitemap(c.url.searchParams.get("after") ?? "")
      ),
    method: "GET",
    pattern: /^\/catalog\/sitemap$/,
  },
  {
    handle: withResource(async (c) => {
      const data = await input(
        c.request,
        z.strictObject({
          categories: z.array(z.string().min(1).max(80)).max(8),
        })
      );
      return json(
        await c.service.setCategories(
          c.resource,
          await c.actor(),
          data.categories
        )
      );
    }),
    method: "PATCH",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/categories$/,
  },

  {
    handle: (c) =>
      json({
        local_slice: ["local", "localhost", "127.0.0.1"].includes(
          c.url.hostname
        ),
        ok: true,
      }),
    method: "GET",
    pattern: /^\/health$/,
  },
  {
    handle: async (c) => {
      await c.actor();
      return json(c.auth.profile());
    },
    method: "GET",
    pattern: /^\/auth\/me$/,
  },
  {
    handle: async (c) =>
      json(
        await c.service.catalog(
          c.url.searchParams.get("game_id") ?? "minecraft"
        )
      ),
    method: "GET",
    pattern: /^\/games$/,
  },
  {
    handle: async (c, m) =>
      json(await c.service.checkSlug(await c.actor(), m[1], m[2])),
    method: "GET",
    pattern: /^\/resources\/check\/([^/]+)\/([^/]+)$/,
  },
  {
    handle: async (c) =>
      json(
        await c.service.create(
          await c.actor(),
          await input(c.request, resourceInput)
        ),
        201
      ),
    method: "POST",
    pattern: /^\/resources$/,
  },
  {
    handle: async (c, m) =>
      c.service.download(m[1], await c.optionalActor(), c.signal),
    method: "GET",
    pattern: /^\/files\/([^/]+)\/download$/,
  },
  {
    handle: withResource(async (c) =>
      json(await c.service.upload(c.resource, await c.actor(), c.request), 201)
    ),
    method: "POST",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/uploads$/,
  },
  {
    handle: withResource(async (c) =>
      json(await c.service.publishResource(c.resource, await c.actor()))
    ),
    method: "POST",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/publish$/,
  },
  {
    handle: withResource(async (c, m) =>
      json(
        await c.service.publishVersion(
          c.resource,
          await c.actor(),
          m[3],
          c.url.origin
        )
      )
    ),
    method: "POST",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/versions\/([^/]+)\/publish$/,
  },
  {
    handle: withResource(async (c) =>
      json(
        await c.service.createVersion(
          c.resource,
          await c.actor(),
          await input(c.request, versionInput),
          c.url.origin
        ),
        201
      )
    ),
    method: "POST",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/versions$/,
  },
  {
    handle: withResource(async (c) =>
      json(
        await c.service.listVersions(
          c.resource,
          await c.optionalActor(),
          c.url.origin
        )
      )
    ),
    method: "GET",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/versions$/,
  },
  {
    handle: withResource(async (c, m) =>
      json(
        await c.service.getVersion(
          c.resource,
          m[3],
          await c.optionalActor(),
          c.url.origin
        )
      )
    ),
    method: "GET",
    pattern: /^\/resources\/([^/]+)\/([^/]+)\/versions\/([^/]+)$/,
  },
  {
    handle: withResource(async (c) =>
      json(await c.service.presentResource(c.resource, await c.optionalActor()))
    ),
    method: "GET",
    pattern: /^\/resources\/([^/]+)\/([^/]+)$/,
  },
];
const authStatus = (error: AuthError) => {
  if (error.code === "SERVICE_UNAVAILABLE") {
    return 503;
  }
  return error.code === "FORBIDDEN" ? 403 : 401;
};
const databaseCause = (error: unknown): string =>
  error instanceof Error
    ? `${error.message} ${databaseCause(error.cause)}`
    : "";
const databaseErrorResponse = (error: unknown) => {
  if (
    /document cycle|invalid document parent|document scope immutable|CHECK constraint/.test(
      databaseCause(error)
    )
  ) {
    return json(
      { error: { message: "Invalid document structure or scope" } },
      400
    );
  }
  if (/UNIQUE constraint/.test(databaseCause(error))) {
    return json(
      { error: { message: "Slug already exists in this folder or resource" } },
      409
    );
  }
};
const knownErrorResponse = (error: unknown) => {
  if (error instanceof HttpError) {
    return json({ error: { message: error.message } }, error.status);
  }
  if (error instanceof AuthError) {
    return json(
      { error: { message: "Authentication unavailable" } },
      authStatus(error)
    );
  }
  if (error instanceof StorageError) {
    return json(
      { error: { message: "File operation failed" } },
      error.code === "forbidden" ? 403 : 409
    );
  }
};
const errorResponse = (error: unknown) =>
  databaseErrorResponse(error) ??
  knownErrorResponse(error) ??
  json({ error: { message: "Service unavailable" } }, 503);

const createActor = (
  request: Request,
  signal: AbortSignal,
  auth: Identity,
  service: Service
) => {
  let userId: string | undefined;
  return async () => {
    if (userId) {
      return userId;
    }
    const actor = await auth
      .for(audience("resources"))
      .required(request, { signal });
    const profile = auth.profile();
    if (profile) {
      await service.ensureUser(profile);
    }
    userId = actor.subjectId;
    return userId;
  };
};
const optionalIdentity = (actor: () => Promise<string>) => async () => {
  try {
    return await actor();
  } catch (error) {
    if (error instanceof AuthError && error.code === "UNAUTHORIZED") {
      return;
    }
    throw error;
  }
};
const corsHeaders = (request: Request) => {
  const headers = new Headers({
    "cache-control": "private, no-store",
    vary: "Origin",
  });
  const origin = request.headers.get("origin");
  if (origin) {
    headers.set("access-control-allow-origin", origin);
    headers.set("access-control-allow-credentials", "true");
  }
  headers.set(
    "access-control-allow-methods",
    "GET, POST, PATCH, PUT, DELETE, OPTIONS"
  );
  headers.set(
    "access-control-allow-headers",
    "Content-Type, X-CSRF-Token, Authorization, X-Filename, X-File-Size, X-Locale, Accept-Language"
  );
  return headers;
};
const dispatch = async (context: RequestContext) => {
  const path = context.url.pathname
    .replace(/^\/api\/v1(?=\/)/, "")
    .replace(/\/$/, "");
  for (const route of routes) {
    const match = route.pattern.exec(path);
    if (match && route.method === context.request.method) {
      return await route.handle(context, match);
    }
  }
  throw new HttpError(404, "Route not in this slice");
};
const respond = async (
  request: Request,
  signal: AbortSignal,
  auth: Identity,
  service: Service,
  support: Support
) => {
  const actor = createActor(request, signal, auth, service);
  try {
    const authentication = await authResponse(request, auth);
    if (authentication) {
      return authentication;
    }
    return await dispatch({
      actor,
      auth,
      optionalActor: optionalIdentity(actor),
      request,
      service,
      signal,
      support,
      url: new URL(request.url),
    });
  } catch (error) {
    return errorResponse(error);
  }
};
const protectedResponse = async (
  request: Request,
  signal: AbortSignal,
  auth: Identity,
  service: Service,
  support: Support,
  frontendOrigin: string
) => {
  try {
    requireCsrf(request, frontendOrigin);
    return await respond(request, signal, auth, service, support);
  } catch (error) {
    return errorResponse(error);
  }
};
export const createHttpHandler =
  (
    service: Service,
    auth: Identity,
    frontendOrigin: string,
    support: Support
  ) =>
  async ({ request, signal }: { request: Request; signal: AbortSignal }) => {
    const origin = request.headers.get("origin");
    if (
      origin &&
      origin !== frontendOrigin &&
      origin !== new URL(request.url).origin
    ) {
      return json({ error: { message: "Origin denied" } }, 403);
    }
    const headers = corsHeaders(request);
    if (request.method === "OPTIONS") {
      return new Response(null, { headers, status: 204 });
    }
    const response = await protectedResponse(
      request,
      signal,
      auth,
      service,
      support,
      frontendOrigin
    );
    for (const [key, value] of headers) {
      response.headers.set(key, value);
    }
    return response;
  };
