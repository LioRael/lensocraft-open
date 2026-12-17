import assert from "node:assert/strict";
import { test } from "node:test";

import {
  create,
  setup,
  expectStatus,
  ids,
  archive,
  version,
} from "./support.mjs";
const scenario = (name, run) => test(name, async (t) => run(await setup(t)));
const search = (c, params = {}) =>
  expectStatus(
    c.request(
      `/resources/explore?${new URLSearchParams({ type: "mod", ...params })}`,
      { user: null }
    ),
    200
  );
const assertSearchTotal = async (c, params, total) => {
  const result = await search(c, params);
  assert.equal(result.total, total);
};
const assertDownloads = async (c) => {
  const result = await search(c, { q: "collaborative" });
  assert.equal(result.items[0].downloads, 1);
};
const assertEmptyInbox = async (c) => {
  const result = await expectStatus(c.request("/local/mail"), 200);
  assert.equal(result.items.length, 0);
};
const publicResource = async (c, slug, extra = {}) => {
  const r = await create(c, slug, extra);
  await c.db
    .prepare("UPDATE resources SET status='published' WHERE id=?")
    .bind(r.id)
    .run();
  return r;
};
const metadata = async (
  c,
  r,
  label,
  gameVersion,
  loader,
  status = "published"
) => {
  const id = crypto.randomUUID();
  await c.db
    .prepare(
      "INSERT INTO resource_versions(id,resource_id,game_id,version_number,version_type,status,featured,created_at,updated_at) VALUES(?,?,?,?,?,?,0,?,?)"
    )
    .bind(
      id,
      r.id,
      r.game_id,
      label,
      "release",
      status,
      "2026-01-01",
      "2026-01-01"
    )
    .run();
  await c.db
    .prepare(
      "INSERT INTO version_game_versions(version_id,game_id,version) VALUES(?,?,?)"
    )
    .bind(id, r.game_id, gameVersion)
    .run();
  if (loader) {
    await c.db
      .prepare(
        "INSERT INTO version_compatibility(version_id,game_id,kind,value) VALUES(?,?,'loader',?)"
      )
      .bind(id, r.game_id, loader)
      .run();
  }
};
const tagAndCategory = async (c, slug, tags, categories) => {
  await expectStatus(
    c.request(`/resources/alice/${slug}/tags`, {
      json: { tags },
      method: "PATCH",
    }),
    200
  );
  await expectStatus(
    c.request(`/resources/alice/${slug}/categories`, {
      json: { categories },
      method: "PATCH",
    }),
    200
  );
};
const seedDiscovery = async (c) => {
  const a = await publicResource(c, "search-alpha", { license: "MIT" });
  await metadata(c, a, "1", "1.20.1", "fabric");
  await tagAndCategory(c, "search-alpha", ["utility"], ["utility"]);
  await publicResource(c, "search-beta", { license: "GPL" });
  await publicResource(c, "hytale-alpha", { game_id: "hytale" });
  await create(c, "draft-alpha");
  await publicResource(c, "private-alpha", { visibility: "private" });
  return a;
};
scenario(
  "public D1 discovery combines include/exclude filters without game or draft leakage",
  async (c) => {
    const a = await seedDiscovery(c);
    const result = await search(c, {
      categories: "utility",
      game_versions: "1.20.1",
      license: "MIT",
      loaders: "fabric",
      q: "ALPHA",
      tags: "utility",
    });
    assert.deepEqual(
      result.items.map((r) => r.id),
      [a.id]
    );
    await assertSearchTotal(c, { tags_exclude: "utility" }, 1);
    await assertSearchTotal(c, { game_id: "hytale" }, 1);
  }
);
scenario(
  "version filters must match one published version and exclusions reject any excluded capability",
  async (c) => {
    const r = await publicResource(c, "compat-search");
    await metadata(c, r, "1", "1.20.1", "fabric");
    await metadata(c, r, "2", "1.20.4", "forge");
    await assertSearchTotal(
      c,
      { game_versions: "1.20.4", loaders: "fabric" },
      0
    );
    await assertSearchTotal(c, { loaders_exclude: "forge" }, 0);
    const other = await publicResource(c, "draft-metadata");
    await metadata(c, other, "1", "1.20.1", "fabric", "draft");
    await assertSearchTotal(c, { loaders: "fabric", q: "draft-metadata" }, 0);
    await assertSearchTotal(c, { game_id: "hytale", loaders: "fabric" }, 0);
  }
);
const assertInvalidDiscovery = async (c) => {
  await expectStatus(
    c.request("/resources/explore?type=mod&visibility=private"),
    400
  );
  await expectStatus(
    c.request("/resources/explore?type=mod&sort=sql-injection"),
    400
  );
};
const assertDiscoveryPagination = async (c, a) => {
  await c.db
    .prepare("UPDATE resources SET downloads=9,followers=3 WHERE id=?")
    .bind(a.id)
    .run();
  const first = await search(c, { limit: "1", sort: "downloads" });
  const next = await search(c, {
    limit: "1",
    offset: "1",
    sort: "downloads",
  });
  assert.equal(first.items[0].id, a.id);
  assert.notEqual(first.items[0].id, next.items[0].id);
};
scenario(
  "normalized Unicode substring search pagination and scalar sorts are deterministic and bounded",
  async (c) => {
    const a = await publicResource(c, "unicode-a");
    await publicResource(c, "unicode-b");
    await expectStatus(
      c.request("/resources/alice/unicode-a", {
        json: { name: "ΣΧΕΔΙΟ 中文" },
        method: "PATCH",
      }),
      200
    );
    await assertSearchTotal(c, { q: "σχεδιο 中文" }, 1);
    await assertDiscoveryPagination(c, a);
    await assertInvalidDiscovery(c);
    await assertSearchTotal(c, { q: "' OR 1=1 --" }, 0);
  }
);
const newTeam = (c, slug = "invite-team") =>
  expectStatus(
    c.request("/teams", {
      json: { name: "Synthetic team", slug },
      method: "POST",
    }),
    201
  );
const invite = (c, slug = "invite-team", extra = {}, user = "alice") =>
  c.request(`/teams/${slug}/members/invite`, {
    json: {
      email: "bob@example.test",
      message: "Synthetic",
      role_id: "editor",
      user_id: null,
      ...extra,
    },
    method: "POST",
    user,
  });
const mailbox = async (c) => {
  const result = await expectStatus(
    c.request("/local/mail", { user: "bob" }),
    200
  );
  return result.items[0].text.match(/\/invitations\/([a-f0-9]{64})/)[1];
};
const accept = (c, token, user = "bob") =>
  c.request(`/invitations/${token}/accept`, { method: "POST", user });
const collaborativePublish = async (c, team) => {
  const r = await create(
    c,
    "collaborative",
    { owner_id: team.id, owner_type: "team" },
    "bob"
  );
  const file = await expectStatus(
    c.request("/resources/invite-team/collaborative/uploads", {
      body: archive,
      headers: {
        "x-file-size": String(archive.length),
        "x-filename": "collaboration.jar",
      },
      method: "POST",
      user: "bob",
    }),
    201
  );
  const v = await expectStatus(
    c.request("/resources/invite-team/collaborative/versions", {
      json: version(file.file_id),
      method: "POST",
      user: "bob",
    }),
    201
  );
  await expectStatus(
    c.request(`/resources/invite-team/collaborative/versions/${v.id}/publish`, {
      method: "POST",
      user: "bob",
    }),
    200
  );
  await expectStatus(
    c.request("/resources/invite-team/collaborative/publish", {
      method: "POST",
      user: "bob",
    }),
    200
  );
  await expectStatus(
    c.request(`/resources/${r.id}/fixed-docs/overview`, {
      json: { content: JSON.stringify({ content: [], type: "doc" }) },
      method: "PUT",
      user: "bob",
    }),
    200
  );
  await expectStatus(
    c.request(`/files/${file.file_id}/download`, { user: null }),
    200
  );
  await assertDownloads(c);
  return r;
};
const acceptInvitationChecks = async (c) => {
  await expectStatus(invite(c), 409);
  const token = await mailbox(c);
  await expectStatus(c.request(`/invitations/${token}`), 403);
  await expectStatus(accept(c, token, "alice"), 403);
  await expectStatus(accept(c, token), 200);
  return token;
};
scenario(
  "recipient-bound invitation joins a team for real document/file publication and cannot replay after removal",
  async (c) => {
    const team = await newTeam(c);
    await expectStatus(invite(c), 201);
    const token = await acceptInvitationChecks(c);
    const r = await collaborativePublish(c, team);
    await expectStatus(
      c.request(`/teams/invite-team/members/${ids.bob}`, { method: "DELETE" }),
      200
    );
    await expectStatus(accept(c, token), 409);
    await expectStatus(
      c.request(`/resources/${r.id}/folders`, {
        json: { slug: "denied", title: "Denied" },
        method: "POST",
        user: "bob",
      }),
      403
    );
  }
);
const cancelInvitationChecks = async (c) => {
  const issued = await expectStatus(invite(c), 201);
  const token = await mailbox(c);
  await expectStatus(
    c.request(`/teams/invite-team/invitations/${issued.id}`, {
      method: "DELETE",
      user: "bob",
    }),
    403
  );
  await expectStatus(
    c.request(`/teams/invite-team/invitations/${issued.id}`, {
      method: "DELETE",
    }),
    200
  );
  await expectStatus(accept(c, token), 409);
};
scenario(
  "invitations expire decline cancel and require verified email and owner authority",
  async (c) => {
    await newTeam(c);
    await cancelInvitationChecks(c);
    await expectStatus(invite(c), 201);
    let token = await mailbox(c);
    await c.db
      .prepare(
        "UPDATE team_invitations SET expires_at=0 WHERE status='pending'"
      )
      .run();
    await expectStatus(accept(c, token), 410);
    await expectStatus(invite(c), 201);
    token = await mailbox(c);
    await expectStatus(
      c.request(`/invitations/${token}/decline`, {
        method: "POST",
        user: "bob",
      }),
      200
    );
    await expectStatus(accept(c, token), 409);
  }
);
const assertNoPending = async (c) => {
  const row = await c.db
    .prepare("SELECT count(*) n FROM team_invitations WHERE status='pending'")
    .first();
  assert.equal(row.n, 0);
};
const assertMailRollback = async (c) => {
  await c.db
    .prepare(
      "CREATE TRIGGER fail_local_mail BEFORE INSERT ON local_invitation_mail BEGIN SELECT RAISE(ABORT,'local mail failure'); END"
    )
    .run();
  await expectStatus(invite(c), 503);
  await assertNoPending(c);
  await c.db.prepare("DROP TRIGGER fail_local_mail").run();
};
scenario(
  "mail capture and membership insertion failures roll back invitation state atomically",
  async (c) => {
    await newTeam(c);
    await assertMailRollback(c);
    await expectStatus(invite(c), 201);
    const token = await mailbox(c);
    await c.db
      .prepare(
        "CREATE TRIGGER fail_invited_member BEFORE INSERT ON team_members BEGIN SELECT RAISE(ABORT,'local membership failure'); END"
      )
      .run();
    await expectStatus(accept(c, token), 503);
    await c.db.prepare("DROP TRIGGER fail_invited_member").run();
    await expectStatus(accept(c, token), 200);
  }
);
const assertInviteAuthority = async (c) => {
  await expectStatus(invite(c, "invite-team", {}, "bob"), 403);
  await expectStatus(invite(c, "invite-team", { role_id: "owner" }), 400);
  await c.db
    .prepare("UPDATE accounts SET email_verified=0 WHERE id=?")
    .bind(ids.bob)
    .run();
  await expectStatus(invite(c), 403);
  await c.db
    .prepare("UPDATE accounts SET email_verified=1 WHERE id=?")
    .bind(ids.bob)
    .run();
};
scenario(
  "role spoofing unverified emails lost inviter authority and wrong mail readers are rejected",
  async (c) => {
    await newTeam(c);
    await assertInviteAuthority(c);
    await expectStatus(invite(c), 201);
    const token = await mailbox(c);
    await assertEmptyInbox(c);
    await c.db
      .prepare("UPDATE owners SET user_id=? WHERE handle=?")
      .bind(ids.bob, "invite-team")
      .run();
    await expectStatus(accept(c, token), 409);
  }
);
scenario(
  "Cloudflare mail boundary uses a fake binding only and escapes invitation markup",
  async (c) => {
    const response = await expectStatus(c.request("/__test/mail-adapter"), 200);
    assert.equal(response.result.messageId, "synthetic-local");
    assert.equal(response.captured.from.email, "sender@example.test");
    assert.equal(response.captured.to, "receiver@example.test");
    assert.ok(response.captured.html.includes("&lt;script&gt;"));
    assert.ok(
      response.captured.text.includes(
        "http://localhost:3000/invitations/synthetic"
      )
    );
  }
);
