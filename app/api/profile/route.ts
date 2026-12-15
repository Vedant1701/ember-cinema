import { env } from "cloudflare:workers";
import { z } from "zod";
import { getChatGPTUser } from "../../chatgpt-auth";
import { byId, type Id } from "@/lib/catalog";
import { blank, updateLibrary, type Library } from "@/lib/library";

export const dynamic = "force-dynamic";
const profile = z.string().regex(/^[a-zA-Z0-9-]{1,40}$/);
const id = z.enum(Object.keys(byId) as [Id, ...Id[]]);
const change = z.discriminatedUnion("type", [
  z.object({
    type: z.enum(["create", "rename"]),
    profile,
    name: z.string().trim().min(1).max(24),
    avatar: z.number().int().min(0).max(5),
  }),
  z.object({ type: z.enum(["delete", "read", "clear"]), profile }),
  z.object({ type: z.literal("autoplay"), profile, value: z.boolean() }),
  z.object({ type: z.enum(["list", "like"]), id, profile, value: z.boolean() }),
  z.object({
    type: z.literal("watch"),
    id,
    profile,
    progress: z
      .object({
        episode: z.number().int().min(0).max(100),
        time: z.number().min(0).max(50000),
        duration: z.number().positive().max(50000),
        updated: z.number().int().min(0),
      })
      .nullable(),
  }),
]);
const json = (v: unknown, status = 200) =>
  Response.json(v, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function owner() {
  const user = await getChatGPTUser();
  return (
    user?.userId ||
    (process.env.NODE_ENV === "development" ? "development" : null)
  );
}
async function read(user: string) {
  const row = await env
    .DB!.prepare("SELECT revision,data FROM libraries WHERE owner=?")
    .bind(user)
    .first<{ data: string; revision: number }>();
  return {
    profiles: row ? (JSON.parse(row.data) as Library) : [blank()],
    revision: row?.revision ?? 0,
  };
}
export async function GET() {
  const user = await owner();
  if (!user) return json({ error: "Sign in required" }, 401);
  return json((await read(user)).profiles);
}
export async function POST(req: Request) {
  const user = await owner();
  if (!user) return json({ error: "Sign in required" }, 401);
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return json({ error: "Invalid request" }, 403);
  const raw = await req.text();
  if (raw.length > 1500) return json({ error: "Too large" }, 413);
  const result = change.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(raw))
      .catch(() => null),
  );
  if (!result.success) return json({ error: "Invalid action" }, 400);
  // Reapply a single change if another device updated this account in the meantime.
  for (let attempt = 0; attempt < 4; attempt++) {
    const { profiles, revision } = await read(user);
    const next = updateLibrary(profiles, result.data);
    if (next === profiles)
      return json({ error: "Profile or episode unavailable" }, 409);
    const blob = JSON.stringify(next);
    const saved = revision
      ? await env
          .DB!.prepare(
            "UPDATE libraries SET data=?,revision=revision+1 WHERE owner=? AND revision=?",
          )
          .bind(blob, user, revision)
          .run()
      : await env
          .DB!.prepare(
            "INSERT OR IGNORE INTO libraries(owner,data) VALUES (?,?)",
          )
          .bind(user, blob)
          .run();
    if (saved.meta.changes === 1) return json(next);
  }
  return json({ error: "Please retry" }, 409);
}
