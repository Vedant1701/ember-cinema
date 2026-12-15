// React interaction tests with a DOM fixture. No network, layout engine or video codec.
import { JSDOM } from "../work/qa/node_modules/jsdom/lib/api.js";
import { test, after } from "node:test";
import { strict as assert } from "node:assert";
import { build } from "esbuild";
const { window: w } = new JSDOM("<div id='root'></div>", {
  url: "https://example.invalid/",
});
for (const k of [
  "window",
  "document",
  "HTMLElement",
  "HTMLButtonElement",
  "HTMLInputElement",
  "HTMLVideoElement",
  "sessionStorage",
  "localStorage",
])
  globalThis[k] = w[k];
globalThis.ResizeObserver = class {
  observe() {}
  disconnect() {}
};
globalThis.requestAnimationFrame = (fn) => setTimeout(fn);
w.scrollTo = () => {};
w.HTMLDialogElement.prototype.showModal = function () {
  this.open = true;
};
w.HTMLDialogElement.prototype.close = function () {
  this.open = false;
};
const mockVideo = w.HTMLVideoElement.prototype;
for (const [name, value] of Object.entries({
  duration: 889,
  paused: false,
  readyState: 4,
  textTracks: [],
}))
  Object.defineProperty(mockVideo, name, {
    configurable: true,
    value,
    writable: true,
  });
mockVideo.play = async function () {
  this.paused = false;
  this.dispatchEvent(new w.Event("playing"));
};
mockVideo.pause = function () {
  this.paused = true;
  this.dispatchEvent(new w.Event("pause"));
};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = await import("react");
const { createRoot } = await import("react-dom/client");
await build({
  entryPoints: ["app/page.tsx", "lib/library.ts"],
  outdir: "work/qa-bundle",
  bundle: true,
  platform: "node",
  format: "esm",
  jsx: "automatic",
  packages: "external",
});
const { default: Home } = await import("../work/qa-bundle/app/page.js");
const { blank, updateLibrary } = await import(
  "../work/qa-bundle/lib/library.js"
);
let state = [blank()];
globalThis.fetch = async (_url, options) => {
  if (options.body) state = updateLibrary(state, JSON.parse(options.body));
  return Response.json(state);
};
const root = createRoot(document.getElementById("root"));
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const btn = (text, context = "") =>
  $$(context + " button").find(
    (b) =>
      b.textContent.trim() === text || b.getAttribute("aria-label") === text,
  );
const run = async (fn) =>
  React.act(async () => {
    fn();
    await new Promise((r) => setTimeout(r, 1));
  });
async function click(name, ctx) {
  const e = typeof name === "string" ? btn(name, ctx) : name;
  assert.ok(e, "Missing " + name);
  await run(() => e.click());
}
const change = (el, value) =>
  run(() => {
    Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(el),
      "value",
    ).set.call(el, value);
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
    el.dispatchEvent(new w.Event("change", { bubbles: true }));
  });
const event = (target, action) =>
  run(() => target.dispatchEvent(new w.Event(action)));
test("home renders, feature carousel wraps and details close", async () => {
  await run(() => root.render(React.createElement(Home)));
  assert.ok($("h1 img[alt=Sintel]"));
  await click("Previous feature");
  assert.equal($("h1").textContent, "ScienceCasts");
  await click("Next feature");
  await click("More Info");
  assert.ok($("dialog[open]"));
  assert.equal($("dialog h2").textContent, "Sintel");
  await click("Close");
  assert.ok(!$("dialog"));
});
test("list, favorites, removal and genre filtering", async () => {
  await click("More Info");
  await click("Add to My List");
  await click("Like");
  await click("Close");
  assert.deepEqual(state[0].likes, ["sintel"]);
  await click("My List", "nav");
  assert.equal($$(".grid .card").length, 1);
  await click("Sintel");
  await click("Remove from My List");
  await click("Close");
  assert.ok($(".empty"));
  await click("Movies", "nav");
  assert.equal($$(".grid .card").length, 19);
  await change($("select"), "Horror");
  assert.equal($$(".grid .card").length, 3);
  await change($("select[aria-label='Sort titles']"), "A–Z");
  assert.equal($(".grid img").alt, "Sprite Fright");
});
test("search, empty results, clear, close and notifications", async () => {
  await click("Search");
  await change($(".find input"), "llamigos");
  assert.equal($(".grid img").alt, "Caminandes");
  await change($(".find input"), "nothingmatchesme");
  assert.ok($(".empty"));
  await click("Clear search");
  assert.equal($$(".grid .card").length, 24);
  await click("Close search");
  await click("Notifications");
  assert.equal(state[0].read, true);
  await click($(".notices .pop button"));
  assert.equal($("dialog h2").textContent, "Singularity");
  await click("Close");
});
test("new profile, rename, switch, preference, history clearing and profile deletion", async () => {
  const profiles = async () => {
    await click("Profiles and settings");
    await click("Manage Profiles");
  };
  await profiles();
  await click("Add Profile");
  await change($("form input"), "Family");
  await click("Avatar 4");
  await click("Save");
  assert.equal(state.length, 2);
  assert.equal(state[1].avatar, 3);
  await profiles();
  await click("Edit Family");
  await change($("form input"), "Shared");
  await click("Save");
  await click("My Profile", ".profile-line");
  await click("Profiles and settings");
  await click("Autoplay next episode");
  assert.equal(state[0].autoplay, false);
  await click("Manage Profiles");
  await click("Edit Shared");
  await click("Clear viewing history");
  await click("Clear history");
  await click("Edit Shared");
  await click("Delete profile");
  await click("Delete");
  assert.equal(state.length, 1);
  await click("Close");
});
test("play, seek, pause, audio, speed, captions, stream switch and resume", async () => {
  await click("Play", ".billboard");
  const video = $("video");
  assert.ok(video.src.endsWith("480p.vp9.webm"));
  await event(video, "loadedmetadata");
  await event(video, "playing");
  await click("Forward 10 seconds");
  assert.equal(video.currentTime, 10);
  await click("Pause");
  assert.equal(state[0].progress.sintel.time, 10);
  await click("Mute");
  assert.ok(btn("Unmute"));
  await click("Playback settings");
  await click("1.5×");
  assert.equal(video.playbackRate, 1.5);
  await click("Subtitles");
  await click("English");
  await click("Playback settings");
  await click("1080p");
  assert.ok(video.src.includes("1080p"));
  await event(video, "loadedmetadata");
  await click("Back to browse");
  assert.ok($("[aria-label='Continue Watching']"));
  await click("Resume", ".billboard");
  await event($("video"), "loadedmetadata");
  assert.equal($("video").currentTime, 10);
  await event($("video"), "ended");
  await click("Back to browse");
  assert.ok(!$("[aria-label='Continue Watching']"));
});
test("series episodes, advancing, history removal and stream failover", async () => {
  await click("TV Shows", "nav");
  assert.equal($$(".grid .card").length, 5);
  await click("Caminandes");
  assert.equal($$(".episodes button").length, 3);
  await click($(".episodes button"));
  await click("Next episode");
  assert.ok($("video").src.includes("Gran_Dillama"));
  const initial = $("video").src;
  await event($("video"), "error");
  assert.notEqual($("video").src, initial);
  await click("Back to browse");
  await click("Close");
  await click("Home", "nav");
  await click("Remove Caminandes from Continue Watching");
  assert.ok(!$("[aria-label='Continue Watching']"));
});
test("subtitle failure does not interrupt the film and slow playback tries a smaller file", async () => {
  await click("Play", ".billboard");
  const video = $("video");
  const original = video.src;
  await event(video, "loadedmetadata");
  await click("Subtitles");
  await click("English");
  await event($('track[srclang="en"]'), "error");
  assert.equal(video.src, original);
  assert.ok($(".caption-notice"));
  await click($(".caption-notice"));
  await event(video, "error");
  assert.ok(video.src.includes("240p"));
  await event(video, "error");
  await event(video, "error");
  assert.ok($(".play-error"));
  assert.equal($(".play-error a").hostname, "commons.wikimedia.org");
  await click("Back to browse");
});
after(() => React.act(() => root.unmount()));
