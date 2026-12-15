import { useEffect, useRef, useState } from "react";
import {
  Captions,
  ChevronLeft,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Dialog } from "./dialog";
import type { Film } from "@/lib/catalog";
import type { Progress } from "@/lib/library";

type Props = {
  film: Film;
  episode: number;
  start: number;
  autoplay: boolean;
  close: () => void;
  next: () => void;
  save: (p: Progress | null) => void;
};
function clock(s: number) {
  const time = Math.max(0, Math.floor(s));
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    (time >= 3600 ? Math.floor(time / 3600) + ":" : "") +
    pad(Math.floor(time / 60) % 60) +
    ":" +
    pad(time % 60)
  );
}
const languages: Record<string, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  hi: "हिन्दी",
  "en-US": "English (US)",
  "en-CA": "English (Canada)",
  "en-GB": "English (UK)",
  "es-419": "Español (Latinoamérica)",
  "es-x-formal": "Español (formal)",
};
function quality(url: string) {
  return url.match(/\.(\d+p)\.vp9\.webm/)?.[1] ?? "Original";
}
export function Player({
  film,
  episode,
  start,
  autoplay,
  close,
  next,
  save,
}: Props) {
  const ep = film.media[episode];
  const hasNext = episode < film.episodes.length - 1;
  const [source, setSource] = useState(
    () =>
      ep.streams.find((s) => quality(s) === "480p") ||
      ep.streams.find((s) => quality(s) === "Original") ||
      ep.streams[0],
  );
  const [time, setTime] = useState(start);
  const [duration, setDuration] = useState(ep.seconds);
  const [menu, setMenu] = useState<"speed" | "cc" | null>(null);
  const [rate, setRate] = useState(1);
  const [lang, setLang] = useState("");
  const [captionError, setCaptionError] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, mute] = useState(false);
  const [paused, pause] = useState(true);
  const [waiting, wait] = useState(true);
  const [error, setError] = useState("");
  const [full, fullscreen] = useState(false);
  const [ended, end] = useState(false);
  const [visible, setVisible] = useState(true);
  const v = useRef<HTMLVideoElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const pos = useRef(start);
  const last = useRef(start);
  const failed = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);
  function wake() {
    setVisible(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), 3000);
  }
  function record() {
    const m = v.current;
    if (
      m &&
      m.currentTime > 0 &&
      !done.current &&
      Number.isFinite(m.duration) &&
      !m.error
    ) {
      last.current = m.currentTime;
      save({
        episode,
        time: m.currentTime,
        duration: m.duration,
        updated: Date.now(),
      });
    }
  }
  function leave() {
    record();
    close();
  }
  function finish() {
    done.current = true;
    save(
      hasNext
        ? {
            episode: episode + 1,
            time: 0,
            duration: film.media[episode + 1].seconds,
            updated: Date.now(),
          }
        : null,
    );
    end(true);
    if (autoplay && hasNext) next();
  }
  function playPause() {
    const m = v.current!;
    if (m.paused) {
      done.current = false;
      end(false);
      m.play().catch(() => {
        wait(false);
        pause(true);
      });
    } else m.pause();
  }
  function seek(sec: number) {
    const m = v.current!;
    if (!m.readyState) return;
    m.currentTime = Math.max(0, Math.min(sec, duration));
    setTime(m.currentTime);
    if (m.currentTime < duration) {
      end(false);
      done.current = false;
    }
    wake();
  }
  function changeSource(url: string) {
    pos.current = v.current?.currentTime || pos.current;
    setSource(url);
    setMenu(null);
    setError("");
    wait(true);
  }
  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (root.current?.requestFullscreen)
      root.current.requestFullscreen().catch(() => {});
    else
      (
        v.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
      )?.webkitEnterFullscreen?.();
  }
  function captions(code: string) {
    setLang(code);
    setCaptionError(false);
    if (!v.current) return;
    for (const t of Array.from(v.current.textTracks))
      t.mode = t.language === code ? "showing" : "disabled";
    setMenu(null);
  }
  function failedMedia() {
    failed.current.add(source);
    const other =
      ep.streams.find(
        (url) => quality(url) === "240p" && !failed.current.has(url),
      ) ||
      ep.streams.find(
        (url) => !failed.current.has(url) && quality(url) !== "Original",
      ) ||
      ep.streams.find((url) => !failed.current.has(url));
    if (other) changeSource(other);
    else {
      wait(false);
      setError(
        "We couldn't load this video. Try again or open it on Wikimedia Commons.",
      );
    }
  }
  useEffect(() => {
    if (!waiting || error) return;
    const timeout = setTimeout(failedMedia, 20000);
    return () => clearTimeout(timeout);
  }, [waiting, source, error]);
  useEffect(() => {
    const change = () => fullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", change);
    const flush = () => record();
    window.addEventListener("pagehide", flush);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("fullscreenchange", change);
    };
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement
      )
        return;
      if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          playPause();
          break;
        case "arrowright":
          seek(v.current!.currentTime + 10);
          break;
        case "arrowleft":
          seek(v.current!.currentTime - 10);
          break;
        case "m":
          mute((x) => !x);
          break;
        case "f":
          toggleFull();
          break;
        default:
          return;
      }
      e.preventDefault();
      wake();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const shown = visible || paused || menu || error;
  return (
    <Dialog label={"Watching " + film.title} variant="player" close={leave}>
      <div
        className={"screen" + (shown ? "" : " hidden-ui")}
        ref={root}
        onPointerMove={wake}
        onPointerDown={wake}
        onFocus={wake}
      >
        <video
          ref={v}
          src={source}
          autoPlay
          playsInline
          muted={muted}
          aria-label={film.title}
          onClick={() => (menu ? setMenu(null) : playPause())}
          onDoubleClick={toggleFull}
          onLoadedMetadata={(e) => {
            const m = e.currentTarget;
            if (Number.isFinite(m.duration)) setDuration(m.duration);
            m.volume = volume;
            m.playbackRate = rate;
            if (pos.current > 0)
              m.currentTime = Math.min(
                pos.current,
                Math.max(0, m.duration - 1),
              );
            if (lang) captions(lang);
          }}
          onPlaying={() => {
            wait(false);
            pause(false);
            wake();
          }}
          onWaiting={() => wait(true)}
          onCanPlay={() => wait(false)}
          onPause={() => {
            pause(true);
            if (!v.current?.ended) record();
          }}
          onEnded={finish}
          onError={(e) => {
            if (e.target === e.currentTarget) failedMedia();
          }}
          onSeeked={() => {
            wait(false);
            record();
          }}
          onTimeUpdate={(e) => {
            const m = e.currentTarget;
            setTime(m.currentTime);
            if (m.readyState && Math.abs(m.currentTime - last.current) > 8)
              record();
          }}
        >
          {Object.keys(ep.tracks).map((l) => (
            <track
              key={l}
              src={
                "/api/captions?id=" + film.id + "&ep=" + episode + "&lang=" + l
              }
              srcLang={l}
              kind="subtitles"
              label={languages[l] || l}
              ref={(node) => {
                if (!node) return;
                // A native track error does not bubble through the video element.
                node.onerror = () => {
                  if (lang === l) {
                    captions("");
                    setCaptionError(true);
                  }
                };
                return () => {
                  node.onerror = null;
                };
              }}
            />
          ))}
        </video>
        {captionError && (
          <button
            className="caption-notice"
            onClick={() => setCaptionError(false)}
          >
            Subtitles unavailable for this language. Dismiss
          </button>
        )}
        {waiting && !error && (
          <span className="spinner" aria-label="Loading video" />
        )}
        {error ? (
          <div className="play-error">
            <h2>Playback unavailable</h2>
            <p>{error}</p>
            <button
              className="primary"
              onClick={() => {
                failed.current.clear();
                setError("");
                wait(true);
                v.current?.load();
              }}
            >
              Retry
            </button>
            <a href={ep.page} target="_blank" rel="noopener noreferrer">
              Open source
            </a>
          </div>
        ) : (
          paused &&
          !waiting &&
          !menu && (
            <button
              className="big-play round"
              aria-label={
                ended && hasNext ? "Play next episode" : "Start playback"
              }
              onClick={ended && hasNext ? next : playPause}
            >
              {ended && hasNext ? <SkipForward /> : <Play fill="white" />}
            </button>
          )
        )}
        <div className="player-top">
          <button onClick={leave} aria-label="Back to browse">
            <ChevronLeft size={36} />
          </button>
          <strong>{film.title}</strong>
          {film.series && (
            <span>
              E{episode + 1} · {film.episodes[episode]}
            </span>
          )}
        </div>
        <div className="player-controls">
          {menu && (
            <section className="settings">
              {menu === "speed" ? (
                <>
                  <strong>Playback speed</strong>
                  <div>
                    {[0.75, 1, 1.25, 1.5, 2].map((n) => (
                      <button
                        key={n}
                        aria-pressed={rate === n}
                        onClick={() => {
                          v.current!.playbackRate = n;
                          setRate(n);
                          setMenu(null);
                        }}
                      >
                        {n}×
                      </button>
                    ))}
                  </div>
                  <strong>Quality</strong>
                  <div>
                    {ep.streams.map((url) => (
                      <button
                        key={url}
                        onClick={() => {
                          if (url !== source) changeSource(url);
                          else setMenu(null);
                        }}
                        aria-pressed={source === url}
                      >
                        {quality(url)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <strong>Subtitles</strong>
                  {["", ...Object.keys(ep.tracks)].map((l) => (
                    <button
                      key={l}
                      onClick={() => captions(l)}
                      aria-pressed={lang === l}
                    >
                      {languages[l] || l || "Off"}
                    </button>
                  ))}
                </>
              )}
            </section>
          )}
          <div className="timeline">
            <input
              aria-label="Seek"
              type="range"
              min="0"
              step=".1"
              max={duration}
              value={time}
              onChange={(e) => seek(+e.target.value)}
              style={{
                background:
                  "linear-gradient(to right,#f5091c " +
                  (time / duration) * 100 +
                  "%,#666 " +
                  (time / duration) * 100 +
                  "%)",
              }}
            />
            <span>
              {clock(time)} / {clock(duration)}
            </span>
          </div>
          <div className="control-row">
            <button aria-label={paused ? "Play" : "Pause"} onClick={playPause}>
              {paused ? <Play fill="white" /> : <Pause fill="white" />}
            </button>
            <button
              aria-label="Back 10 seconds"
              onClick={() => seek(time - 10)}
            >
              <RotateCcw />
              <small>10</small>
            </button>
            <button
              aria-label="Forward 10 seconds"
              onClick={() => seek(time + 10)}
            >
              <RotateCw />
              <small>10</small>
            </button>
            <button
              aria-label={muted ? "Unmute" : "Mute"}
              onClick={() => {
                if (!volume) {
                  v.current!.volume = 1;
                  setVolume(1);
                }
                mute(!muted);
              }}
            >
              {muted || !volume ? <VolumeX /> : <Volume2 />}
            </button>
            <input
              aria-label="Volume"
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={muted ? 0 : volume}
              onChange={(e) => {
                const x = +e.target.value;
                setVolume(x);
                v.current!.volume = x;
                mute(!x);
              }}
            />
            <div className="grow" />
            {hasNext && (
              <button aria-label="Next episode" onClick={finishNext}>
                <SkipForward />
              </button>
            )}
            {!!Object.keys(ep.tracks).length && (
              <button
                aria-label="Subtitles"
                onClick={() => setMenu(menu === "cc" ? null : "cc")}
              >
                <Captions />
              </button>
            )}
            <button
              aria-label="Playback settings"
              onClick={() => setMenu(menu === "speed" ? null : "speed")}
            >
              <Settings />
            </button>
            <button
              aria-label={full ? "Exit fullscreen" : "Fullscreen"}
              onClick={toggleFull}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  );
  function finishNext() {
    done.current = true;
    save({
      episode: episode + 1,
      time: 0,
      duration: film.media[episode + 1].seconds,
      updated: Date.now(),
    });
    next();
  }
}
