import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0000_zippy_iron_lad.sql", "utf8"));
globalThis.mockDB = {
  prepare(sql) {
    const s = db.prepare(sql);
    return {
      bind(...params) {
        return {
          first: async () => s.get(...params),
          run: async () => ({ meta: s.run(...params) }),
        };
      },
    };
  },
};
globalThis.identity = "first";
async function handler(route) {
  const outfile = "work/" + route + "-test.mjs";
  await build({
    entryPoints: ["app/api/" + route + "/route.ts"],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    plugins: [
      {
        name: "bindings",
        setup(b) {
          b.onResolve(
            { filter: /^(cloudflare:workers|.*chatgpt-auth)$/ },
            (a) => ({ path: a.path, namespace: "mock" }),
          );
          b.onLoad({ filter: /.*/, namespace: "mock" }, () => ({
            contents:
              "export const env={ DB:globalThis.mockDB }; export async function getChatGPTUser(){return {userId:globalThis.identity}};",
          }));
        },
      },
    ],
  });
  return import(pathToFileURL(resolve(outfile)));
}
const { GET, POST } = await handler("profile");
const captions = await handler("captions");
const submit = (data, extra = {}) =>
  POST(
    new Request("https://test.invalid/api/profile", {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json", ...extra },
    }),
  );
const command = (type, other = {}) =>
  submit({ type, profile: "main", ...other });
const read = async () => await (await GET()).json();
test("requires an identity and rejects cross-site writes", async () => {
  globalThis.identity = null;
  assert.equal((await GET()).status, 401);
  assert.equal((await command("read")).status, 401);
  globalThis.identity = "first";
  assert.equal(
    (
      await submit(
        { type: "read", profile: "main" },
        { "sec-fetch-site": "cross-site" },
      )
    ).status,
    403,
  );
});
test("rejects malformed or unknown actions, profile ids, titles and episode numbers", async () => {
  for (const value of [
    null,
    {},
    { type: "delete", profile: "!" },
    { type: "list", profile: "main", value: true, id: "unknown" },
    { type: "create", profile: "p", name: " ", avatar: 2 },
  ])
    assert.equal((await submit(value)).status, 400);
  assert.equal(
    (
      await command("watch", {
        id: "sintel",
        progress: { time: 10, duration: 200, episode: 3, updated: 100 },
      })
    ).status,
    409,
  );
  assert.equal((await submit("x".repeat(2000))).status, 413);
});
test("new profile, watchlist persistence and separation between accounts", async () => {
  assert.equal((await read()).length, 1);
  assert.ok((await command("list", { value: true, id: "sintel" })).ok);
  assert.ok(
    (await command("create", { profile: "guest", avatar: 1, name: "Guest" }))
      .ok,
  );
  const profiles = await read();
  assert.deepEqual(
    profiles.map((p) => p.list),
    [["sintel"], []],
  );
  globalThis.identity = "second";
  assert.deepEqual((await read())[0].list, []);
  globalThis.identity = "first";
});
test("keeps simultaneous rating, autoplay and resume writes", async () => {
  const progress = { episode: 1, duration: 147, time: 17, updated: Date.now() };
  const writes = await Promise.all([
    command("watch", { id: "caminandes", progress }),
    command("like", { id: "spring", value: true }),
    command("autoplay", { value: false }),
  ]);
  assert.ok(writes.every((r) => r.ok));
  const p = (await read())[0];
  assert.deepEqual(p.progress.caminandes, progress);
  assert.deepEqual(p.likes, ["spring"]);
  assert.equal(p.autoplay, false);
});
test("clear history, unlike and remove list item", async () => {
  await command("clear");
  await command("like", { id: "spring", value: false });
  await command("list", { id: "sintel", value: false });
  const [p] = await read();
  assert.deepEqual([p.list, p.likes, p.progress], [[], [], {}]);
});
test("rename, enforce five profiles, protect main and delete secondary profile", async () => {
  await command("rename", { profile: "guest", name: "Guest 2", avatar: 3 });
  assert.equal((await read())[1].name, "Guest 2");
  for (const profile of ["a", "b", "c"])
    assert.ok(
      (await command("create", { profile, name: profile, avatar: 0 })).ok,
    );
  assert.equal(
    (await command("create", { profile: "d", name: "d", avatar: 1 })).status,
    409,
  );
  assert.equal((await command("delete")).status, 409);
  assert.ok((await command("delete", { profile: "guest" })).ok);
  assert.equal((await read()).length, 4);
});
test("caption endpoint is bound to the scraped index and verifies upstream type", async () => {
  const request = (q) =>
    captions.GET(new Request("https://test.invalid/api/captions?" + q));
  assert.equal((await request("id=__proto__&lang=en")).status, 404);
  const saved = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response("error", { headers: { "content-type": "text/html" } });
    assert.equal((await request("id=sintel&ep=0&lang=en")).status, 502);
    globalThis.fetch = async (url) => {
      assert.equal(new URL(url).hostname, "commons.wikimedia.org");
      return new Response("WEBVTT", {
        headers: { "content-type": "text/vtt" },
      });
    };
    assert.equal(
      await (await request("id=sintel&ep=0&lang=en")).text(),
      "WEBVTT",
    );
  } finally {
    globalThis.fetch = saved;
  }
});
