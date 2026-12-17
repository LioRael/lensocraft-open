import assert from "node:assert/strict";
import { test } from "node:test";

import { setup, create, expectStatus, ids } from "./support.mjs";
const text = (value) =>
  JSON.stringify({
    content: [{ content: [{ text: value, type: "text" }], type: "paragraph" }],
    type: "doc",
  });
const scenario = (name, run) => test(name, async (t) => run(await setup(t)));
const doc = (c, r, path, user = "alice") =>
  c.request(`/resources/${r.id}/docs/${path}`, { user });
const save = (c, r, path, json, user = "alice") =>
  c.request(`/resources/${r.id}/docs/${path}`, { json, method: "PUT", user });
const createDoc = (c, r, slug, extra = {}) =>
  expectStatus(
    c.request(`/resources/${r.id}/docs`, {
      json: { content: text(slug), slug, title: slug, ...extra },
      method: "POST",
    }),
    201
  );
const folder = (c, r, slug, parent = null) =>
  expectStatus(
    c.request(`/resources/${r.id}/folders`, {
      json: { parent_folder_id: parent, slug, title: slug },
      method: "POST",
    }),
    201
  );
const retained = async (c, r, content) => {
  const result = await expectStatus(doc(c, r, "overview"), 200);
  assert.equal(result.content, content);
};
const publicDocs = async (c, r) => {
  await c.db
    .prepare("UPDATE resources SET status='published' WHERE id=?")
    .bind(r.id)
    .run();
  await createDoc(c, r, "draft");
  await createDoc(c, r, "public", { status: "published" });
  await createDoc(c, r, "old", { status: "archived" });
  const tree = await expectStatus(
    c.request(`/resources/${r.id}/docs`, { user: null }),
    200
  );
  assert.deepEqual(
    tree.root_documents.map((d) => d.slug),
    ["public"]
  );
  await expectStatus(
    c.request(`/resources/${r.id}/docs?include_drafts=true`, { user: "bob" }),
    403
  );
  await expectStatus(doc(c, r, "draft", null), 404);
  await expectStatus(doc(c, r, "old", "bob"), 404);
};
scenario(
  "overview is persistent and public trees do not disclose drafts or archived content",
  async (c) => {
    const r = await create(c, "overview");
    const overview = await expectStatus(doc(c, r, "overview"), 200);
    assert.ok(overview.content.includes("slice"));
    await expectStatus(doc(c, r, "overview", null), 404);
    await publicDocs(c, r);
    const publicOverview = await expectStatus(
      c.request(`/resources/${r.id}/fixed-docs/overview`, { user: null }),
      200
    );
    assert.equal(publicOverview.id, overview.id);
  }
);
const rejectBadSaves = async (c, r, revision) => {
  await expectStatus(
    save(c, r, "overview", {
      content: text("stale"),
      expected_revision: revision,
    }),
    409
  );
  await expectStatus(save(c, r, "overview", { content: "invalid JSON" }), 400);
  await c.db
    .prepare(
      "CREATE TRIGGER test_document_save_failure BEFORE UPDATE ON document_nodes BEGIN SELECT RAISE(ABORT,'injected local write failure'); END"
    )
    .run();
  await expectStatus(
    save(c, r, "overview", { content: text("must not replace") }),
    503
  );
};
scenario(
  "exact document content survives stale invalid and injected failed writes",
  async (c) => {
    const r = await create(c, "save-doc");
    const first = await expectStatus(doc(c, r, "overview"), 200);
    const content = text("持久内容 <script>alert(1)</script> & quoted");
    const saved = await expectStatus(
      save(c, r, "overview", { content, expected_revision: first.revision }),
      200
    );
    assert.equal(saved.content, content);
    assert.ok(saved.content_html.includes("&lt;script&gt;"));
    await rejectBadSaves(c, r, first.revision);
    await retained(c, r, content);
  }
);
scenario(
  "renderer rejects executable URLs unknown nodes and oversized saves without replacing content",
  async (c) => {
    const r = await create(c, "safe-doc");
    const original = await expectStatus(doc(c, r, "overview"), 200);
    await expectStatus(
      save(c, r, "overview", {
        content: JSON.stringify({
          content: [
            {
              marks: [
                {
                  attrs: { href: ["java", "script:alert(1)"].join("") },
                  type: "link",
                },
              ],
              text: "click",
              type: "text",
            },
          ],
          type: "doc",
        }),
      }),
      400
    );
    await expectStatus(
      save(c, r, "overview", {
        content: JSON.stringify({
          content: [{ text: "retain me", type: "unknown-widget" }],
          type: "doc",
        }),
      }),
      400
    );
    await expectStatus(
      save(c, r, "overview", { content: "a".repeat(70_000) }),
      413
    );
    await retained(c, r, original.content);
  }
);
const renameMove = async (c, r, parent) => {
  await expectStatus(
    c.request(`/folders/${parent.id}`, {
      json: { slug: "renamed", title: "Renamed" },
      method: "PUT",
    }),
    200
  );
  await expectStatus(doc(c, r, "parent/child/guide"), 404);
  await expectStatus(doc(c, r, "renamed/child/guide"), 200);
  await expectStatus(
    save(c, r, "renamed/child/guide", { folder_id: null, slug: "root-guide" }),
    200
  );
  const moved = await expectStatus(doc(c, r, "root-guide"), 200);
  assert.equal(moved.folder_id, null);
};
scenario(
  "nested folder paths rename and move correctly and deletion cascades only inside the folder",
  async (c) => {
    const r = await create(c, "tree-docs");
    const parent = await folder(c, r, "parent");
    const child = await folder(c, r, "child", parent.id);
    await createDoc(c, r, "guide", { folder_id: child.id });
    await renameMove(c, r, parent);
    await createDoc(c, r, "nested", { folder_id: child.id });
    await expectStatus(
      c.request(`/folders/${parent.id}`, { method: "DELETE" }),
      204
    );
    await expectStatus(doc(c, r, "renamed/child/nested"), 404);
    await expectStatus(doc(c, r, "root-guide"), 200);
  }
);
const crossScope = async (c, parent) => {
  const other = await create(c, "hytale-doc", { game_id: "hytale" });
  await expectStatus(
    c.request(`/resources/${other.id}/folders`, {
      json: { parent_folder_id: parent.id, slug: "cross", title: "Cross" },
      method: "POST",
    }),
    400
  );
  const item = await createDoc(c, other, "other-doc");
  await expectStatus(
    save(c, other, "other-doc", { folder_id: parent.id }),
    400
  );
  await assert.rejects(
    c.db
      .prepare("UPDATE document_nodes SET parent_folder_id=? WHERE id=?")
      .bind(parent.id, item.id)
      .run()
  );
};
scenario(
  "database guards block concurrent folder cycles self-parenting collisions and cross-project moves",
  async (c) => {
    const r = await create(c, "guard-tree");
    const a = await folder(c, r, "alpha");
    const b = await folder(c, r, "beta");
    const outcomes = await Promise.all([
      c.request(`/folders/${a.id}`, {
        json: { parent_folder_id: b.id },
        method: "PUT",
      }),
      c.request(`/folders/${b.id}`, {
        json: { parent_folder_id: a.id },
        method: "PUT",
      }),
    ]);
    assert.deepEqual(outcomes.map((v) => v.status).toSorted(), [200, 400]);
    await expectStatus(
      c.request(`/folders/${a.id}`, {
        json: { parent_folder_id: a.id },
        method: "PUT",
      }),
      400
    );
    await crossScope(c, a);
    await expectStatus(
      c.request(`/resources/${r.id}/docs`, {
        json: { content: "", slug: "overview", title: "collision" },
        method: "POST",
      }),
      400
    );
  }
);
const narrowDocsGrant = async (c, r) => {
  await c.db
    .prepare(
      "UPDATE team_members SET permissions='[\"docs.edit\"]' WHERE user_id=?"
    )
    .bind(ids.bob)
    .run();
  await expectStatus(
    save(c, r, "overview", { content: text("doc-only editor") }, "bob"),
    200
  );
  await expectStatus(
    c.request("/resources/synthetic-team/team-docs", {
      json: { name: "Denied" },
      method: "PATCH",
      user: "bob",
    }),
    403
  );
  await expectStatus(
    c.request(`/resources/${r.id}/folders`, {
      json: { slug: "denied", title: "Denied" },
      method: "POST",
      user: "bob",
    }),
    403
  );
  await c.db
    .prepare("DELETE FROM team_members WHERE user_id=?")
    .bind(ids.bob)
    .run();
  await expectStatus(
    save(c, r, "overview", { content: text("revoked") }, "bob"),
    403
  );
};
scenario(
  "team document grants are separate from resource grants and revocation is immediate",
  async (c) => {
    const r = await create(c, "team-docs", {
      owner_id: "00000000-0000-4000-8000-000000000003",
      owner_type: "team",
      visibility: "private",
    });
    await expectStatus(doc(c, r, "overview", "bob"), 404);
    await expectStatus(
      c.request("/teams/synthetic-team/members", {
        json: { role: "editor", user_id: ids.bob },
        method: "PUT",
      }),
      200
    );
    await expectStatus(doc(c, r, "overview", "bob"), 200);
    await narrowDocsGrant(c, r);
  }
);
const editResource = async (c, r) => {
  const changed = await expectStatus(
    c.request("/resources/alice/resource-edit", {
      json: {
        expected_revision: r.revision,
        license: null,
        name: "Renamed",
        slug: "renamed-resource",
        source_url: "https://example.test/source",
      },
      method: "PATCH",
    }),
    200
  );
  assert.equal(changed.id, r.id);
  assert.equal(changed.source_url, "https://example.test/source");
  await expectStatus(
    c.request("/resources/alice/renamed-resource", {
      json: { expected_revision: r.revision, name: "Stale" },
      method: "PATCH",
    }),
    409
  );
  await expectStatus(
    c.request("/resources/alice/renamed-resource", {
      json: { game_id: "hytale", owner_id: ids.bob, status: "published" },
      method: "PATCH",
    }),
    400
  );
  await expectStatus(
    c.request("/resources/alice/renamed-resource", {
      json: { name: "Spoof" },
      method: "PATCH",
      user: "bob",
    }),
    403
  );
};
scenario(
  "resource edits retain identity and game scope and tags replace atomically within their project",
  async (c) => {
    const r = await create(c, "resource-edit");
    await editResource(c, r);
    await expectStatus(
      c.request("/resources/alice/renamed-resource/tags", {
        json: { tags: ["工具", "adventure"] },
        method: "PATCH",
      }),
      200
    );
    await expectStatus(
      c.request("/resources/alice/renamed-resource/tags", {
        json: { tags: ["duplicate", "duplicate"] },
        method: "PATCH",
      }),
      400
    );
    const after = await expectStatus(
      c.request("/resources/alice/renamed-resource"),
      200
    );
    assert.deepEqual(after.tags, ["adventure", "工具"]);
    const other = await create(c, "hytale-edit", { game_id: "hytale" });
    assert.deepEqual(other.tags, []);
    await expectStatus(doc(c, r, "overview"), 200);
  }
);
