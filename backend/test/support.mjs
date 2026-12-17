import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";

import { Miniflare, convertV4MiniflareOptions } from "miniflare";

export const archive = Buffer.from(
  "UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==",
  "base64"
);
export const ids = {
  alice: "00000000-0000-4000-8000-000000000001",
  bob: "00000000-0000-4000-8000-000000000002",
};
const migrate = async (db) => {
  const sources = await Promise.all(
    [
      "0001_resource_slice.sql",
      "0002_accounts.sql",
      "0003_tasks.sql",
      "0004_documents.sql",
      "0005_discovery_invitations.sql",
    ].map((name) => readFile(`migrations/${name}`, "utf8"))
  );
  for (const source of sources) {
    const parts = source.split(
      source.includes("--> statement-breakpoint")
        ? "--> statement-breakpoint"
        : ";"
    );
    for (const statement of parts.map((sql) => sql.trim()).filter(Boolean)) {
      await db.prepare(statement).run();
    }
  }
};
const workerOptions = (name, scriptPath, extra = {}) =>
  convertV4MiniflareOptions({
    compatibilityDate: "2026-10-13",
    compatibilityFlags: ["nodejs_compat"],
    modules: true,
    name,
    scriptPath,
    ...extra,
  });
const runtime = (control, uploadMaxBytes) => {
  const app = workerOptions("resources", "dist/faults/resource-faults.js", {
    bindings: {
      FRONTEND_ORIGIN: "http://localhost:3000",
      MAIL_MODE: "local",
      TEST_MODE: "local",
      UPLOAD_MAX_BYTES: uploadMaxBytes,
    },
    d1Databases: ["DB"],
    r2Buckets: ["FILES"],
    serviceBindings: { TEST_FAULTS: () => new Response(control.mode) },
  });
  return new Miniflare({
    ...app,
    host: "127.0.0.1",
    port: 0,
    telemetry: { enabled: false },
  });
};
const client =
  (mf, identity) =>
  async (
    path,
    { user = "alice", method = "GET", json, body, headers = {} } = {}
  ) => {
    const cookie = headers.cookie ?? (user ? identity.cookies[user] : "");
    const response = await mf.dispatchFetch(`http://local${path}`, {
      body: json ? JSON.stringify(json) : body,
      duplex: "half",
      headers: {
        origin: "http://localhost:3000",
        "x-csrf-token": identity.csrf,
        ...(json ? { "content-type": "application/json" } : {}),
        ...headers,
        cookie: `${cookie}; __Host-lensocraft-csrf=${identity.csrf}`,
      },
      method,
    });
    const data = response.headers.get("content-type")?.includes("json")
      ? await response.json()
      : await response.arrayBuffer();
    return { data, headers: response.headers, status: response.status };
  };
export const resource = (slug, extra = {}) => ({
  game_id: "minecraft",
  name: slug,
  owner_id: ids.alice,
  owner_type: "user",
  resource_type: "mod",
  slug,
  summary: "slice",
  ...extra,
});
export const version = (fileId, extra = {}) => ({
  files: [{ file_id: fileId, is_primary: true }],
  game_versions: ["1.20.1"],
  loaders: ["fabric"],
  version_number: "1.0",
  ...extra,
});
export const expectStatus = async (request, status) => {
  const response = await request;
  assert.equal(response.status, status, JSON.stringify(response.data));
  return response.data;
};
const seedAccounts = async (request, identity) => {
  const fixture = JSON.parse(
    await readFile("test/fixtures/synthetic-identities.json", "utf8")
  );
  const imported = await expectStatus(
    request("/__test/import", { json: fixture, method: "POST", user: null }),
    200
  );
  for (const [index, name] of ["alice", "bob"].entries()) {
    await expectStatus(
      request("/auth/activate", {
        json: {
          password: "Synthetic-passphrase-2026",
          token: imported.tickets[index].token,
        },
        method: "POST",
        user: null,
      }),
      200
    );
    const response = await request("/auth/login", {
      json: { identifier: name, password: "Synthetic-passphrase-2026" },
      method: "POST",
      user: null,
    });
    assert.equal(response.status, 200, JSON.stringify(response.data));
    const [setCookie] = response.headers.getSetCookie();
    [identity.cookies[name]] = setCookie.split(";");
  }
  return { fixture, imported };
};
export const setup = async (t, { uploadMaxBytes = "16777216" } = {}) => {
  const control = { mode: "" };
  const mf = runtime(control, uploadMaxBytes);
  t.after(() => mf.dispose());
  const db = await mf.getD1Database("DB", "resources");
  await migrate(db);
  const identity = { cookies: {}, csrf: randomBytes(32).toString("hex") };
  const request = client(mf, identity);
  return {
    control,
    db,
    identity,
    mf,
    request,
    ...(await seedAccounts(request, identity)),
  };
};
export const create = (c, slug, extra = {}, user = "alice") =>
  expectStatus(
    c.request("/resources", {
      json: resource(slug, extra),
      method: "POST",
      user,
    }),
    201
  );
export const upload = (c, slug, options = {}) =>
  c.request(`/resources/alice/${slug}/uploads`, {
    body: archive,
    headers: {
      "x-file-size": String(archive.length),
      "x-filename": "example.jar",
    },
    method: "POST",
    ...options,
  });
export const draft = (c, slug, file, extra = {}) =>
  expectStatus(
    c.request(`/resources/alice/${slug}/versions`, {
      json: version(file.file_id, extra),
      method: "POST",
    }),
    201
  );
export const publishVersion = (c, slug, id) =>
  expectStatus(
    c.request(`/resources/alice/${slug}/versions/${id}/publish`, {
      method: "POST",
    }),
    200
  );
export const publishResource = (c, slug) =>
  expectStatus(
    c.request(`/resources/alice/${slug}/publish`, { method: "POST" }),
    200
  );
export const fileCount = async (c) => {
  const bucket = await c.mf.getR2Bucket("FILES", "resources");
  const listed = await bucket.list();
  return listed.objects.length;
};
export const failedRows = (c) =>
  c.db.prepare("SELECT state FROM lenso_files ORDER BY created_at").all();
