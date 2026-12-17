import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

import {
  archive,
  create,
  draft,
  expectStatus,
  failedRows,
  fileCount,
  ids,
  publishResource,
  publishVersion,
  resource,
  setup,
  upload,
  version,
} from "./support.mjs";
const assertDb = async (c, sql, expected) =>
  assert.deepEqual(await c.db.prepare(sql).first(), expected);
const scenario = (name, run) => test(name, async (t) => run(await setup(t)));
scenario(
  "Lenso D1 login authenticates, anonymous and spoofed owners fail",
  async (c) => {
    const profile = await expectStatus(c.request("/auth/me"), 200);
    assert.equal(profile.id, ids.alice);
    await expectStatus(
      c.request("/resources", {
        json: resource("anonymous"),
        method: "POST",
        user: null,
      }),
      401
    );
    await expectStatus(
      c.request("/resources", {
        json: resource("spoof", { owner_id: ids.bob }),
        method: "POST",
      }),
      403
    );
  }
);
scenario(
  "tampered, duplicate and old authrs cookies fail; logout revokes D1 session",
  async (c) => {
    await expectStatus(
      c.request("/auth/me", {
        headers: { cookie: `${c.identity.cookies.alice}x` },
      }),
      401
    );
    await expectStatus(
      c.request("/auth/me", {
        headers: {
          cookie: `${c.identity.cookies.alice}; ${c.identity.cookies.bob}`,
        },
      }),
      401
    );
    await expectStatus(
      c.request("/auth/me", {
        headers: { cookie: "access_token=old-authrs-signed-value" },
      }),
      401
    );
    await expectStatus(c.request("/auth/logout", { method: "POST" }), 204);
    await expectStatus(c.request("/auth/me"), 401);
  }
);
scenario(
  "disabled account immediately invalidates existing Lenso session",
  async (c) => {
    await c.db
      .prepare("UPDATE accounts SET is_active=0 WHERE id=?")
      .bind(ids.alice)
      .run();
    await expectStatus(
      c.request("/resources", { json: resource("inactive"), method: "POST" }),
      401
    );
  }
);
scenario(
  "streamed upload derives exact hashes and a draft URL remains private",
  async (c) => {
    await create(c, "upload");
    const file = await expectStatus(upload(c, "upload"), 201);
    assert.equal(file.file_size, archive.length);
    assert.equal(
      file.hash_sha1,
      createHash("sha1").update(archive).digest("hex")
    );
    assert.equal(
      file.hash_sha512,
      createHash("sha512").update(archive).digest("hex")
    );
    await expectStatus(
      c.request(`/files/${file.file_id}/download`, { user: null }),
      404
    );
    await expectStatus(
      c.request("/resources/alice/upload", { user: "bob" }),
      404
    );
    await expectStatus(upload(c, "upload", { user: "bob" }), 403);
  }
);
scenario(
  "publication requires validated files and project publication; repeated publish is idempotent",
  async (c) => {
    await create(c, "publish");
    const file = await expectStatus(upload(c, "publish"), 201);
    const v = await draft(c, "publish", file);
    await expectStatus(
      c.request("/resources/alice/publish/publish", { method: "POST" }),
      409
    );
    const first = await publishVersion(c, "publish", v.id);
    const repeated = await publishVersion(c, "publish", v.id);
    assert.equal(first.published_at, repeated.published_at);
    await expectStatus(
      c.request(`/files/${file.file_id}/download`, { user: null }),
      404
    );
    await publishResource(c, "publish");
  }
);
scenario(
  "published download streams original bytes; unrelated cookies do not force login",
  async (c) => {
    await create(c, "download");
    const file = await expectStatus(upload(c, "download"), 201);
    const v = await draft(c, "download", file);
    await publishVersion(c, "download", v.id);
    await publishResource(c, "download");
    const response = await c.request(`/files/${file.file_id}/download`, {
      headers: { cookie: "locale=zh-CN" },
      user: null,
    });
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(response.data), archive);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  }
);
scenario(
  "private published resources cannot leak through a known file URL",
  async (c) => {
    await create(c, "private", { visibility: "private" });
    const file = await expectStatus(upload(c, "private"), 201);
    const v = await draft(c, "private", file);
    await publishVersion(c, "private", v.id);
    await publishResource(c, "private");
    await expectStatus(
      c.request(`/files/${file.file_id}/download`, { user: null }),
      404
    );
    await expectStatus(
      c.request(`/files/${file.file_id}/download`, { user: "bob" }),
      404
    );
    await expectStatus(c.request(`/files/${file.file_id}/download`), 200);
  }
);
scenario(
  "cross-game versions, MC loaders on Hytale and arbitrary external file URLs are rejected",
  async (c) => {
    await create(c, "mc");
    await create(c, "hytale", { game_id: "hytale" });
    const file = await expectStatus(upload(c, "mc"), 201);
    await expectStatus(
      c.request("/resources/alice/hytale/versions", {
        json: version(file.file_id),
        method: "POST",
      }),
      400
    );
    await c.db
      .prepare("INSERT INTO game_versions VALUES('hytale','fixture-hytale')")
      .run();
    await expectStatus(
      c.request("/resources/alice/hytale/versions", {
        json: version(file.file_id, { game_versions: ["fixture-hytale"] }),
        method: "POST",
      }),
      400
    );
    await expectStatus(
      c.request("/resources/alice/hytale/versions", {
        json: version(file.file_id, {
          game_versions: ["fixture-hytale"],
          loaders: [],
        }),
        method: "POST",
      }),
      403
    );
    await expectStatus(
      c.request("/resources/alice/mc/versions", {
        json: version(file.file_id, {
          files: [
            {
              download_url: "https://evil.test/a.jar",
              file_size: 22,
              is_primary: true,
            },
          ],
        }),
        method: "POST",
      }),
      400
    );
  }
);
scenario(
  "DB foreign keys independently prevent cross-game joins and cross-project attachment",
  async (c) => {
    const mc = await create(c, "mc");
    await create(c, "hytale", { game_id: "hytale" });
    await c.db
      .prepare(
        "INSERT INTO game_versions VALUES('hytale','fixture-hytale'),('hytale','1.20.1')"
      )
      .run();
    const f = await expectStatus(upload(c, "hytale"), 201);
    const v = await draft(c, "hytale", f, {
      game_versions: ["fixture-hytale"],
      loaders: [],
    });
    await assert.rejects(
      c.db
        .prepare("INSERT INTO version_game_versions VALUES(?,?,?)")
        .bind(v.id, "minecraft", "1.20.1")
        .run(),
      /FOREIGN KEY/
    );
    const otherFile = await expectStatus(upload(c, "mc"), 201);
    await assert.rejects(
      c.db
        .prepare("INSERT INTO version_files VALUES(?,?,?,?)")
        .bind(v.id, mc.id, otherFile.file_id, 1)
        .run(),
      /FOREIGN KEY/
    );
  }
);
scenario("duplicate attachment rolls back the complete D1 batch", async (c) => {
  await create(c, "atomic");
  const file = await expectStatus(upload(c, "atomic"), 201);
  await draft(c, "atomic", file);
  await expectStatus(
    c.request("/resources/alice/atomic/versions", {
      json: version(file.file_id, { version_number: "2" }),
      method: "POST",
    }),
    409
  );
  const count = await c.db
    .prepare("SELECT count(*) n FROM resource_versions")
    .first();
  assert.equal(count.n, 1);
});
scenario(
  "content type, filename, ZIP directory and advertised size are checked before publication",
  async (c) => {
    await create(c, "validation");
    await expectStatus(
      upload(c, "validation", {
        headers: { "x-file-size": "22", "x-filename": "a.exe" },
      }),
      400
    );
    await expectStatus(
      upload(c, "validation", {
        headers: { "x-file-size": "22", "x-filename": "..%2Fa.jar" },
      }),
      400
    );
    await expectStatus(
      upload(c, "validation", {
        headers: {
          "content-type": "text/html",
          "x-file-size": "22",
          "x-filename": "a.jar",
        },
      }),
      415
    );
    await expectStatus(
      upload(c, "validation", {
        body: Buffer.from("PK\u0003\u0004".padEnd(22, "x")),
      }),
      409
    );
    await expectStatus(
      upload(c, "validation", {
        headers: {
          "x-file-size": String(16 * 1024 * 1024 + 1),
          "x-filename": "a.jar",
        },
      }),
      413
    );
    assert.equal(await fileCount(c), 0);
  }
);
scenario(
  "lying size is rejected while streaming and the unread source is cancelled",
  async (c) => {
    await create(c, "stream");
    const result = await expectStatus(c.request("/__test/stream"), 200);
    assert.equal(result.status, 409);
    assert.equal(result.cancelled, true);
    assert.ok(result.produced < 16 * 1024 * 1024);
    assert.equal(await fileCount(c), 0);
  }
);
scenario(
  "R2 write before/after acknowledgement failures remove objects and retain failed rows",
  async (c) => {
    await create(c, "r2");
    c.control.mode = "put-before";
    await expectStatus(upload(c, "r2"), 409);
    c.control.mode = "put-after";
    await expectStatus(upload(c, "r2"), 409);
    assert.equal(await fileCount(c), 0);
    const rows = await failedRows(c);
    assert.deepEqual(
      rows.results.map((row) => row.state),
      ["failed", "failed"]
    );
  }
);
scenario(
  "a failed cleanup remains private and is removed by idempotent local reconciliation",
  async (c) => {
    await create(c, "recover");
    c.control.mode = "put-after-delete-fails";
    await expectStatus(upload(c, "recover"), 503);
    assert.equal(await fileCount(c), 1);
    c.control.mode = "";
    const reconciled = await expectStatus(c.request("/__test/reconcile"), 200);
    assert.equal(reconciled.deleted, 1);
    assert.equal(await fileCount(c), 0);
    const again = await expectStatus(c.request("/__test/reconcile"), 200);
    assert.equal(again.deleted, 0);
  }
);
scenario(
  "hash-record database failure compensates an otherwise successful R2 upload",
  async (c) => {
    await create(c, "db-failure");
    await c.db
      .prepare(
        "CREATE TRIGGER test_fail_hash BEFORE INSERT ON resource_uploads BEGIN SELECT RAISE(ABORT,'test hash insert failure'); END"
      )
      .run();
    await expectStatus(upload(c, "db-failure"), 503);
    assert.equal(await fileCount(c), 0);
    const rows = await failedRows(c);
    assert.deepEqual(
      rows.results.map((row) => row.state),
      ["deleted"]
    );
  }
);
scenario(
  "metadata failure plus R2 delete failure retains a retryable deletion intent",
  async (c) => {
    await create(c, "double-failure");
    await c.db
      .prepare(
        "CREATE TRIGGER test_fail_hash BEFORE INSERT ON resource_uploads BEGIN SELECT RAISE(ABORT,'test hash insert failure'); END"
      )
      .run();
    c.control.mode = "delete-only-fails";
    await expectStatus(upload(c, "double-failure"), 503);
    assert.equal(await fileCount(c), 1);
    c.control.mode = "";
    const result = await expectStatus(c.request("/__test/reconcile"), 200);
    assert.equal(result.deleted, 1);
    assert.equal(await fileCount(c), 0);
  }
);
const seedTeams = async (c) => {
  await c.db
    .prepare(
      "INSERT INTO owners VALUES('team-a','team','team-a','Team A',?),('team-b','team','team-b','Team B',?)"
    )
    .bind(ids.alice, ids.alice)
    .run();
  await c.db
    .prepare(
      "INSERT INTO team_members VALUES('team-a',?,'[\"resources.create\",\"resources.edit\"]','[]')"
    )
    .bind(ids.bob)
    .run();
};
scenario(
  "Lenso session member identity cannot cross teams and revocation blocks writes",
  async (c) => {
    await seedTeams(c);
    await create(
      c,
      "project",
      { owner_id: "team-a", owner_type: "team" },
      "bob"
    );
    await expectStatus(
      c.request("/resources", {
        json: resource("other", { owner_id: "team-b", owner_type: "team" }),
        method: "POST",
        user: "bob",
      }),
      403
    );
    await expectStatus(
      c.request("/resources/team-a/project/uploads", {
        body: archive,
        headers: { "x-file-size": "22", "x-filename": "a.jar" },
        method: "POST",
        user: "bob",
      }),
      201
    );
    await c.db
      .prepare(
        "UPDATE team_members SET overrides='[\"-resources.edit\"]' WHERE owner_id='team-a'"
      )
      .run();
    await expectStatus(
      c.request("/resources/team-a/project/uploads", {
        body: archive,
        headers: { "x-file-size": "22", "x-filename": "a.jar" },
        method: "POST",
        user: "bob",
      }),
      403
    );
    await c.db
      .prepare("DELETE FROM team_members WHERE owner_id='team-a'")
      .run();
    await expectStatus(
      c.request("/resources/team-a/project", { user: "bob" }),
      404
    );
  }
);
scenario(
  "untrusted Origin cannot use a valid session cookie for mutations",
  async (c) => {
    await expectStatus(
      c.request("/resources", {
        headers: { origin: "https://evil.test" },
        json: resource("csrf"),
        method: "POST",
      }),
      403
    );
  }
);
scenario("test controls refuse a non-local request host", async (c) => {
  const rejected = await c.mf.dispatchFetch(
    "https://production.example/__test/reconcile"
  );
  assert.equal(rejected.status, 403);
});
test("test issuers and fault controls are absent from the product bundle", async () => {
  const bundle = await readFile("dist/index.js", "utf8");
  assert.equal(bundle.includes("TEST_FAULTS"), false);
  assert.equal(bundle.includes("LENSOCRAFT_TEST_ONLY"), false);
});
scenario(
  "registration validates passwords and uses D1 sessions without legacy services",
  async (c) => {
    await expectStatus(
      c.request("/auth/register", {
        json: {
          email: "new@example.test",
          password: "short",
          password_confirm: "short",
          username: "newuser",
        },
        method: "POST",
        user: null,
      }),
      400
    );
    const registered = await c.request("/auth/register", {
      json: {
        email: "new@example.test",
        password: "Synthetic-new-user-2026",
        password_confirm: "Synthetic-new-user-2026",
        username: "newuser",
      },
      method: "POST",
      user: null,
    });
    assert.equal(registered.status, 200);
    assert.ok(registered.headers.get("set-cookie").includes("HttpOnly"));
    await expectStatus(
      c.request("/auth/login", {
        json: { identifier: "newuser", password: "wrong" },
        method: "POST",
        user: null,
      }),
      401
    );
    await assertDb(c, "SELECT count(*) n FROM auth_sessions", { n: 3 });
  }
);
scenario(
  "offline synthetic import is idempotent and activation tickets are one-time",
  async (c) => {
    const repeated = await expectStatus(
      c.request("/__test/import", { json: c.fixture, method: "POST" }),
      200
    );
    assert.deepEqual(repeated, { already_applied: true, tickets: [] });
    await expectStatus(
      c.request("/auth/activate", {
        json: {
          password: "Second-passphrase-2026",
          token: c.imported.tickets[0].token,
        },
        method: "POST",
        user: null,
      }),
      409
    );
    const invalid = await c.mf.dispatchFetch("http://local/__test/import", {
      body: JSON.stringify({
        ...c.fixture,
        password_hash: "never-import-real-hashes",
      }),
      method: "POST",
    });
    assert.equal(invalid.status, 500);
    const mapping = await c.db
      .prepare(
        "SELECT account_id FROM external_identities WHERE source=? AND subject=?"
      )
      .bind("authrs-synthetic", ids.alice)
      .first();
    assert.equal(mapping.account_id, ids.alice);
  }
);
const publishTeamFixture = async (c) => {
  const file = await expectStatus(
    c.request("/resources/local-team/shared/uploads", {
      body: archive,
      headers: {
        "x-file-size": String(archive.length),
        "x-filename": "team.jar",
      },
      method: "POST",
      user: "bob",
    }),
    201
  );
  const draftVersion = await expectStatus(
    c.request("/resources/local-team/shared/versions", {
      json: version(file.file_id),
      method: "POST",
      user: "bob",
    }),
    201
  );
  await expectStatus(
    c.request(
      `/resources/local-team/shared/versions/${draftVersion.id}/publish`,
      { method: "POST", user: "bob" }
    ),
    200
  );
  await expectStatus(
    c.request("/resources/local-team/shared/publish", {
      method: "POST",
      user: "bob",
    }),
    200
  );
  await expectStatus(
    c.request(`/files/${file.file_id}/download`, { user: null }),
    200
  );
};
scenario(
  "team API roles scope publication and revocation takes effect immediately",
  async (c) => {
    const team = await expectStatus(
      c.request("/teams", {
        json: { name: "Local team", slug: "local-team" },
        method: "POST",
      }),
      201
    );
    await expectStatus(
      c.request("/teams/local-team/members", {
        json: { role: "viewer", user_id: ids.bob },
        method: "PUT",
      }),
      200
    );
    await expectStatus(
      c.request("/resources", {
        json: resource("denied", { owner_id: team.id, owner_type: "team" }),
        method: "POST",
        user: "bob",
      }),
      403
    );
    await expectStatus(
      c.request("/teams/local-team/members", {
        json: { role: "editor", user_id: ids.alice },
        method: "PUT",
        user: "bob",
      }),
      403
    );
    await expectStatus(
      c.request("/teams/local-team/members", {
        json: { role: "editor", user_id: ids.bob },
        method: "PUT",
      }),
      200
    );
    await create(c, "shared", { owner_id: team.id, owner_type: "team" }, "bob");
    await publishTeamFixture(c);
    await expectStatus(
      c.request(`/teams/local-team/members/${ids.bob}`, { method: "DELETE" }),
      200
    );
    await expectStatus(
      c.request("/resources/local-team/shared/uploads", {
        body: archive,
        headers: {
          "x-file-size": String(archive.length),
          "x-filename": "team.jar",
        },
        method: "POST",
        user: "bob",
      }),
      403
    );
  }
);
const publishHytaleFixture = async (c) => {
  const file = await expectStatus(upload(c, "hy-category"), 201);
  const v = await draft(c, "hy-category", file, {
    game_versions: ["synthetic-hytale-1"],
    loaders: [],
  });
  await publishVersion(c, "hy-category", v.id);
  await publishResource(c, "hy-category");
  const download = await expectStatus(
    c.request(`/files/${file.file_id}/download`, { user: null }),
    200
  );
  assert.deepEqual(Buffer.from(download), archive);
};
scenario(
  "game-scoped categories and public sitemap never expose drafts or private resources",
  async (c) => {
    await create(c, "mc-category");
    await create(c, "hy-category", { game_id: "hytale" });
    await expectStatus(
      c.request("/resources/alice/mc-category/categories", {
        json: { categories: ["world"] },
        method: "PATCH",
      }),
      400
    );
    await expectStatus(
      c.request("/resources/alice/hy-category/categories", {
        json: { categories: ["world"] },
        method: "PATCH",
      }),
      200
    );
    const hytale = await expectStatus(
      c.request("/categories?game_id=hytale&resource_type=mod"),
      200
    );
    assert.deepEqual(
      hytale.map((category) => category.slug),
      ["world"]
    );
    await publishHytaleFixture(c);
    const sitemap = await expectStatus(
      c.request("/catalog/sitemap", { user: null }),
      200
    );
    assert.deepEqual(
      sitemap.items.map((item) => item.slug),
      ["hy-category"]
    );
  }
);
scenario(
  "CSRF token and trusted origin are both required for cookie writes",
  async (c) => {
    await expectStatus(
      c.request("/teams", {
        headers: { "x-csrf-token": "" },
        json: { name: "CSRF", slug: "csrf-team" },
        method: "POST",
      }),
      403
    );
    const methods = await expectStatus(
      c.request("/auth/methods", { user: null }),
      200
    );
    assert.equal(methods.minimum_password_length, 12);
    const limits = await expectStatus(
      c.request("/limits", { user: null }),
      200
    );
    assert.equal(limits.upload_max_bytes, 16 * 1024 * 1024);
  }
);
const failScheduledCleanup = async (c) => {
  await create(c, "scheduled");
  c.control.mode = "put-after-delete-fails";
  await expectStatus(upload(c, "scheduled"), 503);
  c.control.mode = "delete-only-fails";
  for (const attempt of [1, 2, 3]) {
    const failed = await c.mf.dispatchFetch(
      "http://local/__test/scheduled?time=600000"
    );
    assert.equal(failed.status, 500);
    if (attempt < 3) {
      await delay(1100);
    }
  }
  await assertDb(c, "SELECT state,attempt FROM lenso_d1_task_job", {
    attempt: 3,
    state: "failed",
  });
};
scenario(
  "scheduled Lenso task persists failures then recovers with bounded idempotent cleanup",
  async (c) => {
    await failScheduledCleanup(c);
    c.control.mode = "";
    const worker = await c.mf.getWorker("resources");
    await worker.scheduled({ scheduledTime: 660_000 });
    assert.equal(await fileCount(c), 0);
    await worker.scheduled({ scheduledTime: 660_000 });
    await assertDb(c, "SELECT count(*) n FROM lenso_d1_task_job", { n: 2 });
  }
);
test("configured lower upload limit is enforced by the Worker and advertised to clients", async (t) => {
  const c = await setup(t, { uploadMaxBytes: "22" });
  await create(c, "lower-limit");
  const limits = await expectStatus(c.request("/limits"), 200);
  assert.equal(limits.upload_max_bytes, 22);
  const bytes = Buffer.concat([archive, Buffer.from([0])]);
  await expectStatus(
    upload(c, "lower-limit", {
      body: bytes,
      headers: {
        "x-file-size": String(bytes.length),
        "x-filename": "large.jar",
      },
    }),
    413
  );
  assert.equal(await fileCount(c), 0);
});
