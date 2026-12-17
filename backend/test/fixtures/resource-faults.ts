// Test entry only: not imported by src/index.ts or any production configuration.
import { importSyntheticIdentities } from "@backend/import-identities";
import app from "@backend/index";
import {
  cloudflareInvitationSender,
  invitationEmail,
} from "@backend/invitation-mail";
import { runMaintenance } from "@backend/maintenance";
import { reconcileFailedUploads } from "@backend/reconcile";
import * as schema from "@backend/schema";
import { startApp } from "@lenso/core";
import { createD1Plugin } from "@lenso/db/d1";
import { createR2StoragePlugin } from "@lenso/storage/r2";
import { drizzle } from "drizzle-orm/d1";

interface TestEnv extends Env {
  TEST_FAULTS: Fetcher;
  TEST_MODE: string;
}
const faultedBucket = (bucket: R2Bucket, mode: string) =>
  new Proxy(bucket, {
    get(target, key) {
      if (key === "put") {
        return async (...args: Parameters<R2Bucket["put"]>) => {
          if (mode === "put-before") {
            throw new Error("test R2 unavailable");
          }
          const result = await target.put(...args);
          if (mode.startsWith("put-after")) {
            throw new Error("test acknowledgement lost");
          }
          return result;
        };
      }
      if (
        key === "delete" &&
        ["put-after-delete-fails", "delete-only-fails"].includes(mode)
      ) {
        return async () => {
          await Promise.reject(new Error("test delete unavailable"));
        };
      }
      const value = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
const reconcile = async (env: TestEnv) => {
  const database = createD1Plugin({ binding: env.DB, id: "database", schema });
  const storage = createR2StoragePlugin({
    binding: env.FILES,
    id: "resource-files",
  });
  const running = await startApp({ plugins: [database, storage] });
  try {
    return Response.json(
      await reconcileFailedUploads(running.get(database), running.get(storage))
    );
  } finally {
    await running.stop();
  }
};
const streamProbe = async (
  request: Request,
  env: TestEnv,
  ctx: ExecutionContext
) => {
  const state = { cancelled: false, produced: 0 };
  const body = new ReadableStream({
    cancel() {
      state.cancelled = true;
    },
    pull(controller) {
      state.produced += 65_536;
      controller.enqueue(new Uint8Array(65_536));
    },
  });
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  headers.set("x-file-size", "22");
  headers.set("x-filename", "a.jar");
  const response = await app.fetch(
    new Request("http://local/resources/alice/stream/uploads", {
      body,
      headers,
      method: "POST",
    }),
    env,
    ctx
  );
  await response.text();
  return Response.json({ ...state, status: response.status });
};
const faultMode = async (env: TestEnv) => {
  const response = await env.TEST_FAULTS.fetch("https://test-only/config");
  return response.text();
};
const scheduledProbe = async (request: Request, env: TestEnv) =>
  Response.json(
    await runMaintenance(
      { ...env, FILES: faultedBucket(env.FILES, await faultMode(env)) },
      Number(new URL(request.url).searchParams.get("time") ?? "60000")
    )
  );
const mailAdapterProbe = async () => {
  let captured: EmailMessage | EmailMessageBuilder | undefined;
  const binding = {
    send(message: EmailMessage | EmailMessageBuilder) {
      captured = message;
      return Promise.resolve({ messageId: "synthetic-local" });
    },
  };
  const sender = cloudflareInvitationSender(binding, {
    email: "sender@example.test",
    name: "Synthetic",
  });
  const result = await sender(
    invitationEmail(
      "receiver@example.test",
      "<script>Test</script>",
      "http://localhost:3000/invitations/synthetic"
    )
  );
  return Response.json({ captured, result });
};
const testHandlers: Record<
  string,
  (request: Request, env: TestEnv, ctx: ExecutionContext) => Promise<Response>
> = {
  "/__test/import": async (request, env) =>
    Response.json(
      await importSyntheticIdentities(
        drizzle(env.DB, { schema }),
        await request.json()
      )
    ),
  "/__test/mail-adapter": mailAdapterProbe,
  "/__test/reconcile": (_request, env) => reconcile(env),
  "/__test/scheduled": scheduledProbe,
  "/__test/stream": streamProbe,
};
export default {
  async fetch(request: Request, env: TestEnv, ctx: ExecutionContext) {
    if (
      env.TEST_MODE !== "local" ||
      !["local", "localhost", "127.0.0.1"].includes(
        new URL(request.url).hostname
      )
    ) {
      return new Response(null, { status: 403 });
    }
    const handle = testHandlers[new URL(request.url).pathname];
    if (handle) {
      return handle(request, env, ctx);
    }
    return app.fetch(
      request,
      { ...env, FILES: faultedBucket(env.FILES, await faultMode(env)) },
      ctx
    );
  },
  scheduled: app.scheduled,
};
