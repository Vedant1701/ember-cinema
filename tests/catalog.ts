import { test } from "node:test";
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { films, byId, match, runtime, art, rights } from "../lib/catalog";
import { blank, recommendations, updateLibrary } from "../lib/library";
import media from "../data/media.json";
test("there is one catalog item per imported title and all art exists", () => {
  assert.deepEqual(Object.keys(byId).sort(), Object.keys(media).sort());
  for (const f of films) {
    assert.ok(existsSync("public" + art(f)));
    assert.equal(f.media.length, f.episodes.length);
    for (const e of f.media) {
      assert.ok(e.seconds > 0);
      assert.ok(
        e.streams.length &&
          e.streams.every(
            (u) =>
              new URL(u).hostname === "upload.wikimedia.org" &&
              u.endsWith(".webm"),
          ),
      );
      assert.ok(e.rights.length);
      assert.match(
        rights(e).url,
        /^https:\/\/(creativecommons.org|commons.wikimedia.org)\//,
      );
      assert.ok(
        Object.values(e.tracks).every((u) => u.includes("trackformat=vtt")),
      );
    }
  }
});
test("search handles punctuation, people, genres, episodes and year", () => {
  for (const [film, q] of [
    [byId.sherlock, "sherlock jr"],
    [byId.charge, "sci fi"],
    [byId.kid, "Chaplin"],
    [byId.caminandes, "LLAMIGOS"],
    [byId.phantom, "1925"],
  ] as const)
    assert.ok(match(film, q));
  assert.equal(match(byId.kid, "animated"), false);
});
test("runtime formatting handles rounding and hour boundaries", () => {
  assert.deepEqual([0, 89, 120, 3599, 7201, 4700].map(runtime), [
    "1m",
    "1m",
    "2m",
    "1h",
    "2h",
    "1h 18m",
  ]);
});
test("recommendations prioritize matching genres without repeating watched or saved titles", () => {
  const p = blank();
  p.likes = ["science"];
  p.list = ["mars"];
  const result = recommendations(p);
  assert.equal(result[0].id, "tour");
  assert.ok(!result.some((f) => ["science", "mars"].includes(f.id)));
});
test("updating progress is immutable and removing a title leaves the other intact", () => {
  const a = [blank()];
  const progress = { episode: 0, time: 30, duration: 100, updated: 1 };
  const b = updateLibrary(a, {
    type: "watch",
    id: "sintel",
    profile: "main",
    progress,
  });
  const c = updateLibrary(b, {
    type: "watch",
    id: "steel",
    profile: "main",
    progress,
  });
  const d = updateLibrary(c, {
    type: "watch",
    id: "sintel",
    profile: "main",
    progress: null,
  });
  assert.deepEqual(a[0].progress, {});
  assert.deepEqual(c[0].progress, { sintel: progress, steel: progress });
  assert.deepEqual(d[0].progress, { steel: progress });
});
