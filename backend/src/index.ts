import { definePlugin } from "@lenso/core/plugin";
import { createD1Plugin } from "@lenso/db/d1";
import { createFilesPlugin } from "@lenso/storage/files";
import type { FileAction, FileRecord } from "@lenso/storage/files";
import { createR2StoragePlugin } from "@lenso/storage/r2";
import { createSqliteFileQueries } from "@lenso/storage/sqlite";
import { createWebPlugin } from "@lenso/web";
import { createWorkerHandler } from "@lenso/workers";

import { identityPlugin } from "./auth";
import { createCatalogService } from "./catalog";
import { createDiscoveryService } from "./discovery";
import { createDocumentService } from "./documents";
import { createFolderService } from "./folders";
import { createHttpHandler } from "./http";
import { createInvitationService } from "./invitations";
import { uploadLimit } from "./limits";
import { runMaintenance } from "./maintenance";
import { settlingR2Binding } from "./r2";
import { createResourceEditor } from "./resource-edit";
import type { Access } from "./resources";
import { createResourceService } from "./resources";
import * as schema from "./schema";
import { createTeamService } from "./teams";

const fileAuthorization = ({
  access,
  action,
  file,
}: {
  access: Access;
  action: FileAction;
  file: Readonly<FileRecord>;
}) =>
  file.tenantId === access.resourceId &&
  file.ownerId === access.userId &&
  ["upload", "metadata", "read", "delete"].includes(action);
const handler = createWorkerHandler<Env>((env) => {
  const database = createD1Plugin({ binding: env.DB, id: "database", schema });
  const storage = createR2StoragePlugin({
    binding: settlingR2Binding(env.FILES),
    id: "resource-files",
  });
  const identity = identityPlugin(database);
  const files = createFilesPlugin({
    authorize: fileAuthorization,
    database,
    id: "files",
    queries: createSqliteFileQueries,
    storages: [storage],
  });
  const resources = definePlugin({
    id: "resources",
    requires: [database, files, storage],
    setup: (context) =>
      createResourceService(
        context.get(database),
        context.get(files),
        context.get(storage),
        uploadLimit(env.UPLOAD_MAX_BYTES)
      ),
  });
  const web = createWebPlugin({
    fetch: (context) =>
      createHttpHandler(
        context.get(resources),
        context.get(identity),
        env.FRONTEND_ORIGIN,
        {
          catalog: createCatalogService(context.get(database)),
          discovery: createDiscoveryService(
            context.get(database),
            context.get(resources)
          ),
          documents: createDocumentService(context.get(database)),
          editor: createResourceEditor(context.get(database)),
          folders: createFolderService(context.get(database)),
          invitations: createInvitationService(
            context.get(database),
            env.FRONTEND_ORIGIN
          ),
          mailMode: env.MAIL_MODE,
          teams: createTeamService(context.get(database)),
          uploadMaxBytes: uploadLimit(env.UPLOAD_MAX_BYTES),
        }
      ),
    id: "http",
    requires: [resources, identity, database],
    router: () => ({}),
  });
  return { plugins: [database, storage, identity, files, resources, web], web };
});

export default {
  ...handler,
  scheduled: async (event: ScheduledController, env: Env) => {
    await runMaintenance(env, event.scheduledTime);
  },
};
