import { byId, type Id } from "@/lib/catalog";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const film = byId[params.get("id") as Id];
  const track =
    film?.media?.[Number(params.get("ep"))]?.tracks?.[params.get("lang") || ""];
  if (
    typeof track !== "string" ||
    !track.startsWith(
      "https://commons.wikimedia.org/w/api.php?action=timedtext&",
    )
  )
    return new Response(null, { status: 404 });
  const response = await fetch(track, {
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("text/vtt")
  )
    return new Response(null, { status: 502 });
  return new Response(response.body, {
    headers: {
      "Content-Type": "text/vtt; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
