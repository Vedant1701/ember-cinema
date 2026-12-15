"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  ListPlus,
  Pencil,
  Play,
  Plus,
  Search,
  ThumbsUp,
  X,
} from "lucide-react";
import {
  films,
  selection,
  byId,
  art,
  cover,
  match,
  runtime,
  rights,
  type Film,
  type Id,
} from "@/lib/catalog";
import { recommendations, type Profile, type Progress } from "@/lib/library";
import { Dialog } from "./dialog";
import { Profiles, Avatar } from "./profiles";
import { useLibrary } from "./use-library";
import { Player } from "./player";

const pages = [
  "Home",
  "TV Shows",
  "Movies",
  "New & Popular",
  "My List",
] as const;
type Page = (typeof pages)[number];
const features = selection(["sintel", "charge", "spring", "science"]);
const trending = selection([
  "charge",
  "spring",
  "steel",
  "singularity",
  "sprite",
  "bunny",
  "caminandes",
  "wing",
  "dream",
]);
const picks = selection([
  "coffee",
  "lost",
  "science",
  "wing",
  "phantom",
  "caminandes",
  "kid",
  "dream",
  "felix",
]);
const news = selection(["singularity", "wing", "charge"]);
const genres = Array.from(new Set(films.flatMap((f) => f.genres))).sort();
const hd = (f: Film) =>
  f.media[0].streams.some((url) => url.includes(".1080p."));
const playIcon = <Play size={23} fill="currentColor" strokeWidth={1.4} />;

function Meta({ film: f }: { film: Film }) {
  return (
    <div className="meta">
      <span>{f.year}</span>
      <i />
      <span>
        {f.series
          ? f.episodes.length + " Episodes"
          : runtime(f.media[0].seconds)}
      </span>
      {f.genres.slice(0, 2).map((tag) => (
        <span className="tag" key={tag}>
          <i />
          {tag}
        </span>
      ))}
      {hd(f) && <span className="hd">HD</span>}
    </div>
  );
}
function Card({
  film: f,
  open,
  progress,
  remove,
}: {
  film: Film;
  open: (f: Film) => void;
  progress?: Progress;
  remove?: () => void;
}) {
  return (
    <div className="tile">
      <button className="card" onClick={() => open(f)} aria-label={f.title}>
        <img
          loading="lazy"
          src={art(f)}
          alt={f.title}
          width="550"
          height="309"
        />
        <span className="card-hover">
          <span className="round">
            <Info />
          </span>
        </span>
        {progress && (
          <span className="progress">
            <span
              style={{
                width:
                  Math.max(2, (100 * progress.time) / progress.duration) + "%",
              }}
            />
          </span>
        )}
      </button>
      {remove && (
        <button
          className="round discard"
          title="Remove from Continue Watching"
          aria-label={"Remove " + f.title + " from Continue Watching"}
          onClick={remove}
        >
          <X size={17} />
        </button>
      )}
    </div>
  );
}
function Rail({
  name,
  items,
  open,
  profile,
  remove,
}: {
  name: string;
  items: Film[];
  open: (f: Film) => void;
  profile?: Profile;
  remove?: (f: Film) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState([false, false]);
  useEffect(() => {
    const d = strip.current;
    if (!d) return;
    const update = () =>
      setEnds([
        d.scrollLeft > 3,
        d.scrollWidth - d.clientWidth - d.scrollLeft > 3,
      ]);
    const ro = new ResizeObserver(update);
    ro.observe(d);
    d.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      ro.disconnect();
      d.removeEventListener("scroll", update);
    };
  }, [items.length]);
  function slide(dir: number) {
    const d = strip.current!;
    const card =
      d.firstElementChild!.getBoundingClientRect().width +
      parseFloat(getComputedStyle(d).gap);
    d.scrollBy({
      left: dir * card * Math.max(1, Math.floor((d.clientWidth * 0.95) / card)),
      behavior: "smooth",
    });
  }
  if (!items.length) return null;
  return (
    <section className="rail" aria-label={name}>
      <h2>{name}</h2>
      <div className="rail-wrap">
        {ends[0] && (
          <button
            className="nav-edge prev"
            onClick={() => slide(-1)}
            aria-label={"Previous in " + name}
          >
            <ChevronLeft />
          </button>
        )}
        <div className="strip" ref={strip}>
          {items.map((f) => (
            <Card
              key={f.id}
              film={f}
              open={open}
              progress={profile?.progress[f.id]}
              remove={remove ? () => remove(f) : undefined}
            />
          ))}
        </div>
        {ends[1] && (
          <button
            className="nav-edge next"
            onClick={() => slide(1)}
            aria-label={"Next in " + name}
          >
            <ChevronRight />
          </button>
        )}
      </div>
    </section>
  );
}
function Hero({
  show,
  play,
  profile,
}: {
  show: (f: Film) => void;
  play: (f: Film) => void;
  profile: Profile;
}) {
  const [index, set] = useState(0);
  const f = features[index];
  const shift = (n: number) =>
    set((index + n + features.length) % features.length);
  const touch = useRef(0);
  return (
    <section
      className={"billboard " + f.id}
      aria-label="Featured"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = touch.current - e.changedTouches[0].clientX;
        if (Math.abs(dx) > 65) shift(Math.sign(dx));
      }}
    >
      <img
        key={f.id}
        className="backdrop"
        src={cover(f)}
        alt=""
        fetchPriority="high"
      />
      <div className="shade" />
      <div className="hero-body" key={"body" + f.id} aria-live="polite">
        <div className="feature-label">
          <svg
            width="19"
            height="26"
            viewBox="0 0 19 26"
            fill="#f50818"
            aria-hidden="true"
          >
            <path d="M1 0h17v5H7v5h9v5H7v6l11-1v5L1 26z" />
          </svg>
          {f.series ? "Series" : "Film"}
        </div>
        <h1>
          {index === 0 ? <img src="/sintel.svg" alt="Sintel" /> : f.title}
        </h1>
        <Meta film={f} />
        <p>{f.description}</p>
        <div className="actions">
          <button className="primary" onClick={() => play(f)}>
            {playIcon}
            {profile.progress[f.id] ? "Resume" : "Play"}
          </button>
          <button className="secondary" onClick={() => show(f)}>
            <Info /> More Info
          </button>
        </div>
      </div>
      <div className="slide-controls">
        <button
          className="round"
          onClick={() => shift(-1)}
          aria-label="Previous feature"
        >
          <ChevronLeft />
        </button>
        <div>
          {features.map((item, i) => (
            <button
              key={item.id}
              aria-label={"Feature " + item.title}
              aria-current={index === i}
              onClick={() => set(i)}
            >
              <span />
            </button>
          ))}
        </div>
        <button
          className="round"
          onClick={() => shift(1)}
          aria-label="Next feature"
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
function Credits({ film: f }: { film: Film }) {
  return (
    <details className="credits">
      <summary>Credits &amp; sources</summary>
      <p>{f.credit}</p>
      {f.media.map((ep, i) => {
        const lic = rights(ep);
        return (
          <div key={ep.page}>
            <a target="_blank" rel="noopener noreferrer" href={ep.page}>
              {f.episodes[i]}
            </a>{" "}
            ·{" "}
            <a href={lic.url} target="_blank" rel="noopener noreferrer">
              {lic.label}
            </a>
          </div>
        );
      })}
      <small>
        Video and available subtitles via Wikimedia Commons. Cover art is an
        original interpretation.
      </small>
    </details>
  );
}
function Grid({ items, open }: { items: Film[]; open: (f: Film) => void }) {
  return (
    <div className="grid">
      {items.map((f) => (
        <Card key={f.id} film={f} open={open} />
      ))}
    </div>
  );
}
export default function Home() {
  const { profiles, profile, dispatch, choose, ready, error } = useLibrary();
  const [page, setPage] = useState<Page>("Home");
  const [feature, show] = useState<Film | null>(null);
  const [playing, watch] = useState<{
    film: Film;
    episode: number;
    start: number;
  } | null>(null);
  const [manage, setManage] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [genre, setGenre] = useState("All Genres");
  const [sort, setSort] = useState("Featured");
  const [menu, setMenu] = useState<"profiles" | "news" | "browse" | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const header = useRef<HTMLElement>(null);
  const searching = query !== null;
  const home = !searching && page === "Home";
  const saved = feature && profile.list.includes(feature.id);
  const liked = feature && profile.likes.includes(feature.id);
  const current = feature && profile.progress[feature.id];
  const key = profile.id;
  function go(target: Page) {
    setQuery(null);
    setPage(target);
    setGenre("All Genres");
    setSort("Featured");
    setMenu(null);
    window.scrollTo(0, 0);
  }
  function select(id: string) {
    choose(id);
    go("Home");
  }
  function find() {
    setQuery("");
    setGenre("All Genres");
    setSort("Featured");
    setMenu(null);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => search.current?.focus());
  }
  function play(f: Film, episode?: number, fromStart = false) {
    const p = profile.progress[f.id];
    const ep = episode ?? p?.episode ?? 0;
    watch({
      film: f,
      episode: ep,
      start: !fromStart && p?.episode === ep ? p.time : 0,
    });
  }
  useEffect(() => {
    const hide = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setMenu(null);
    };
    const scroll = () => setScrolled(window.scrollY > 24);
    const keys = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (menu) setMenu(null);
        else setQuery(null);
      }
      if (
        e.key === "/" &&
        !searching &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        find();
      }
    };
    document.addEventListener("pointerdown", hide);
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("keydown", keys);
    scroll();
    return () => {
      document.removeEventListener("pointerdown", hide);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("keydown", keys);
    };
  }, [menu, searching]);

  let collection = searching
    ? films.filter((f) => match(f, query!))
    : page === "My List"
      ? selection(profile.list)
      : page === "TV Shows"
        ? films.filter((f) => f.series)
        : page === "Movies"
          ? films.filter((f) => !f.series)
          : [...films].sort((a, b) => b.year - a.year);
  const genreOptions = genres.filter((g) =>
    collection.some((f) => f.genres.includes(g)),
  );
  if (genre !== "All Genres")
    collection = collection.filter((f) => f.genres.includes(genre));
  if (sort === "A–Z") collection.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "Newest") collection.sort((a, b) => b.year - a.year);
  const resume = films
    .filter((f) => profile.progress[f.id])
    .sort(
      (a, b) =>
        profile.progress[b.id]!.updated - profile.progress[a.id]!.updated,
    );
  const personal =
    profile.likes.length + profile.list.length + resume.length > 0;
  const navigation = pages.map((p) => (
    <button
      key={p}
      onClick={() => go(p)}
      aria-current={page === p && !searching ? "page" : undefined}
    >
      {p}
    </button>
  ));
  const toggle = (which: "profiles" | "news" | "browse") =>
    setMenu(menu === which ? null : which);
  function selectMenu(
    name: string,
    value: string,
    set: (s: string) => void,
    items: string[],
  ): ReactNode {
    return (
      <label className="sort">
        <select
          aria-label={name}
          value={value}
          onChange={(e) => set(e.target.value)}
        >
          {items.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
        <ChevronDown size={16} />
      </label>
    );
  }

  return (
    <>
      <header
        ref={header}
        className={
          (scrolled || !home || menu ? "solid " : "") +
          (searching ? "searching" : "")
        }
      >
        <button
          className="brand"
          aria-label="Ember Home"
          onClick={() => go("Home")}
        >
          <img src="/ember.svg" alt="Ember" />
        </button>
        <nav>{navigation}</nav>
        <div className="mobile-nav">
          <button
            onClick={() => toggle("browse")}
            aria-expanded={menu === "browse"}
          >
            Browse <ChevronDown size={15} />
          </button>
          {menu === "browse" && <div className="pop">{navigation}</div>}
        </div>
        <div className="tools">
          {searching ? (
            <div className="find">
              <Search size={21} />
              <input
                ref={search}
                aria-label="Search titles, genres or people"
                placeholder="Titles, genres, people"
                value={query!}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setGenre("All Genres");
                }}
              />
              <button aria-label="Close search" onClick={() => setQuery(null)}>
                <X size={21} />
              </button>
            </div>
          ) : (
            <button aria-label="Search" onClick={find}>
              <Search />
            </button>
          )}
          <div className="notices">
            <button
              aria-label="Notifications"
              aria-expanded={menu === "news"}
              onClick={() => {
                toggle("news");
                if (!profile.read && ready)
                  dispatch({ type: "read", profile: key });
              }}
            >
              <Bell />
              {!profile.read && <span />}
            </button>
            {menu === "news" && (
              <div className="pop">
                <strong>New on Ember</strong>
                {news.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setMenu(null);
                      show(f);
                    }}
                  >
                    <img alt="" src={art(f)} />
                    <span>
                      {f.title}
                      <small>
                        {f.genres[0]} · {runtime(f.media[0].seconds)}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="accounts">
            <button
              aria-label="Profiles and settings"
              aria-expanded={menu === "profiles"}
              onClick={() => toggle("profiles")}
            >
              <Avatar index={profile.avatar} />
              {menu === "profiles" ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>
            {menu === "profiles" && (
              <div className="pop">
                {profiles.map((p) => (
                  <button key={p.id} onClick={() => select(p.id)}>
                    <Avatar index={p.avatar} />
                    {p.name}
                    {key === p.id && <Check size={17} />}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setMenu(null);
                    setManage(true);
                  }}
                >
                  <Pencil size={18} />
                  Manage Profiles
                </button>
                <button
                  role="switch"
                  aria-checked={profile.autoplay}
                  onClick={() =>
                    dispatch({
                      type: "autoplay",
                      profile: key,
                      value: !profile.autoplay,
                    })
                  }
                >
                  Autoplay next episode
                  <span className="switch" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main>
        {home ? (
          <>
            <Hero show={show} play={play} profile={profile} />
            <div className="rows" key={profile.id}>
              <Rail
                name="Continue Watching"
                items={resume}
                open={(f) => play(f)}
                profile={profile}
                remove={(f) =>
                  dispatch({
                    type: "watch",
                    profile: key,
                    id: f.id,
                    progress: null,
                  })
                }
              />
              <Rail name="Trending Now" items={trending} open={show} />
              <Rail
                name="Top Picks for You"
                items={personal ? recommendations(profile).slice(0, 10) : picks}
                open={show}
              />
              <Rail
                name="My List"
                items={selection(profile.list)}
                open={show}
              />
              <Rail
                name="Series"
                items={films.filter((f) => f.series)}
                open={show}
              />
              <Rail
                name="Sci-Fi & Fantasy"
                items={selection([
                  "sintel",
                  "dream",
                  "cosmos",
                  "charge",
                  "steel",
                  "lost",
                  "spring",
                  "singularity",
                ])}
                open={show}
              />
              <Rail
                name="Classic Cinema"
                items={films.filter((f) => f.genres.includes("Classics"))}
                open={show}
              />
              <Rail
                name="Animated Shorts"
                items={selection([
                  "bunny",
                  "wing",
                  "coffee",
                  "hero",
                  "glass",
                  "spring",
                  "sprite",
                  "charge",
                  "cosmos",
                ])}
                open={show}
              />
            </div>
          </>
        ) : (
          <section className="browse">
            <div className="filters">
              <h1>
                {searching
                  ? query
                    ? "Results for “" + query + "”"
                    : "Browse All"
                  : page}
              </h1>
              <div>
                {genreOptions.length > 0 &&
                  selectMenu("Genre", genre, setGenre, [
                    "All Genres",
                    ...genreOptions,
                  ])}
                {collection.length > 1 &&
                  selectMenu("Sort titles", sort, setSort, [
                    "Featured",
                    "Newest",
                    "A–Z",
                  ])}
              </div>
            </div>
            {collection.length ? (
              <Grid items={collection} open={show} />
            ) : (
              <div className="empty">
                {searching ? (
                  <>
                    <Search size={46} />
                    <h2>No titles found</h2>
                    <p>Try a different title, genre or name.</p>
                    <button className="secondary" onClick={find}>
                      Clear search
                    </button>
                  </>
                ) : (
                  <>
                    <ListPlus size={50} />
                    <h2>Your list is empty</h2>
                    <p>Open a title and select + to save it here.</p>
                    <button className="secondary" onClick={() => go("Home")}>
                      Explore titles
                    </button>
                  </>
                )}
              </div>
            )}
          </section>
        )}
      </main>
      <footer>
        <img alt="Ember" src="/ember.svg" />
        <span>Open films and series</span>
        <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          Back to top <ChevronUp size={16} />
        </button>
      </footer>
      {error && (
        <div className="sync-error" role="status">
          Profile sync unavailable. Changes may only last for this session.{" "}
          <button onClick={() => location.reload()}>Retry</button>
        </div>
      )}
      {manage && (
        <Profiles
          profiles={profiles}
          active={key}
          choose={select}
          dispatch={dispatch}
          close={() => setManage(false)}
        />
      )}
      {feature && !playing && (
        <Dialog key={feature.id} label={feature.title} close={() => show(null)}>
          <div className="detail-cover">
            <img
              alt=""
              src={features.includes(feature) ? cover(feature) : art(feature)}
            />
          </div>
          <div className="detail-body">
            <h2>{feature.title}</h2>
            <Meta film={feature} />
            <p>{feature.description}</p>
            <div className="actions">
              <button className="primary" onClick={() => play(feature)}>
                {playIcon}
                {current ? "Resume" : "Play"}
              </button>
              <button
                className="round"
                disabled={!ready}
                title={saved ? "Remove from My List" : "Add to My List"}
                aria-label={saved ? "Remove from My List" : "Add to My List"}
                aria-pressed={!!saved}
                onClick={() =>
                  dispatch({
                    type: "list",
                    profile: key,
                    id: feature.id,
                    value: !saved,
                  })
                }
              >
                {saved ? <Check /> : <Plus />}
              </button>
              <button
                className="round"
                disabled={!ready}
                title={liked ? "Remove like" : "Like"}
                aria-label={liked ? "Remove like" : "Like"}
                aria-pressed={!!liked}
                onClick={() =>
                  dispatch({
                    type: "like",
                    profile: key,
                    id: feature.id,
                    value: !liked,
                  })
                }
              >
                <ThumbsUp size={19} fill={liked ? "currentColor" : "none"} />
              </button>
              {current && (
                <button
                  className="restart"
                  onClick={() => play(feature, current.episode, true)}
                >
                  Start over
                </button>
              )}
            </div>
            {feature.series && (
              <section className="episodes">
                <h3>Episodes</h3>
                {feature.episodes.map((title, i) => (
                  <button key={title} onClick={() => play(feature, i)}>
                    <span>{i + 1}</span>
                    <span>
                      {title}
                      {current?.episode === i && (
                        <small>Continue watching</small>
                      )}
                    </span>
                    <span>{runtime(feature.media[i].seconds)}</span>
                    <Play size={18} />
                  </button>
                ))}
              </section>
            )}
            <Credits film={feature} />
            <h3>More Like This</h3>
            <Grid
              items={films
                .filter(
                  (f) =>
                    f !== feature &&
                    f.genres.some((g) => feature.genres.includes(g)),
                )
                .slice(0, 3)}
              open={show}
            />
          </div>
        </Dialog>
      )}
      {playing && (
        <Player
          key={playing.film.id + "-" + playing.episode}
          {...playing}
          close={() => watch(null)}
          autoplay={profile.autoplay}
          next={() => play(playing.film, playing.episode + 1, true)}
          save={(progress) =>
            dispatch({
              type: "watch",
              profile: key,
              id: playing.film.id,
              progress,
            })
          }
        />
      )}
    </>
  );
}
