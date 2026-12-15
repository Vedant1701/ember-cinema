import { useState, useEffect, useRef, useCallback } from "react";
import { blank, updateLibrary, type Library, type Action } from "@/lib/library";

export function useLibrary() {
  const [profiles, setProfiles] = useState<Library>([blank()]);
  const [active, setActive] = useState("main");
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const fallback = useRef(false);
  const cacheKey = "ember-preview-v1";
  useEffect(() => {
    let ignore = false;
    const remote = fetch("/api/profile", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return (await r.json()) as Library;
      })
      .catch(() => {
        fallback.current = true;
        if (!ignore) setError(true);
        try {
          return JSON.parse(
            sessionStorage.getItem(cacheKey) || "null",
          ) as Library | null;
        } catch {
          return null;
        }
      });
    queue.current = remote.then((data) => {
      if (ignore) return;
      setProfiles(data || [blank()]);
      try {
        setActive(localStorage.getItem("ember-profile") || "main");
      } catch {}
      setReady(true);
    });
    return () => {
      ignore = true;
    };
  }, []);
  const choose = (id: string) => {
    setActive(id);
    try {
      localStorage.setItem("ember-profile", id);
    } catch {}
  };
  const dispatch = useCallback((change: Action) => {
    setProfiles((prev) => updateLibrary(prev, change));
    pending.current++;
    queue.current = queue.current
      .then(async () => {
        if (fallback.current) {
          try {
            const data = JSON.parse(
              sessionStorage.getItem(cacheKey) || "null",
            ) || [blank()];
            sessionStorage.setItem(
              cacheKey,
              JSON.stringify(updateLibrary(data, change)),
            );
          } catch {}
          return;
        }
        const r = await fetch("/api/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change),
          keepalive: true,
        });
        if (!r.ok) throw Error();
        const fresh: Library = await r.json();
        if (pending.current === 1) setProfiles(fresh);
      })
      .catch(() => setError(true))
      .finally(() => {
        pending.current--;
      });
  }, []);
  const profile = profiles.find((p) => p.id === active) || profiles[0];
  return { profiles, profile, choose, dispatch, ready, error };
}
