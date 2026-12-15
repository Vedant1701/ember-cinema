import { type Id, byId, films } from "./catalog";

export type Progress = {
  episode: number;
  time: number;
  duration: number;
  updated: number;
};
export type Profile = {
  id: string;
  name: string;
  avatar: number;
  autoplay: boolean;
  read: boolean;
  list: Id[];
  likes: Id[];
  progress: Partial<Record<Id, Progress>>;
};
export type Library = Profile[];
export type Action =
  | { type: "create" | "rename"; profile: string; name: string; avatar: number }
  | { type: "delete" | "read" | "clear"; profile: string }
  | { type: "autoplay"; profile: string; value: boolean }
  | { type: "list" | "like"; profile: string; id: Id; value: boolean }
  | { type: "watch"; profile: string; id: Id; progress: Progress | null };

export const blank = (
  id = "main",
  name = "My Profile",
  avatar = 0,
): Profile => ({
  id,
  name,
  avatar,
  list: [],
  likes: [],
  progress: {},
  autoplay: true,
  read: false,
});
export function updateLibrary(library: Library, action: Action): Library {
  const existing = library.find((p) => p.id === action.profile);
  if (action.type === "create") {
    if (existing || library.length >= 5) return library;
    return [...library, blank(action.profile, action.name, action.avatar)];
  }
  if (!existing) return library;
  if (action.type === "delete")
    return existing.id === "main"
      ? library
      : library.filter((p) => p !== existing);
  const p = { ...existing };
  switch (action.type) {
    case "rename":
      p.name = action.name;
      p.avatar = action.avatar;
      break;
    case "read":
      p.read = true;
      break;
    case "clear":
      p.progress = {};
      break;
    case "autoplay":
      p.autoplay = action.value;
      break;
    case "like":
    case "list": {
      const field = action.type === "like" ? "likes" : "list";
      const rest = p[field].filter((id) => id !== action.id);
      p[field] = action.value ? [action.id, ...rest] : rest;
      break;
    }
    case "watch": {
      p.progress = { ...p.progress };
      if (action.progress) {
        if (!byId[action.id]?.media[action.progress.episode]) return library;
        p.progress[action.id] = action.progress;
      } else delete p.progress[action.id];
      break;
    }
  }
  return library.map((item) => (item === existing ? p : item));
}
export function recommendations(profile: Profile) {
  const tastes = [
    ...profile.likes,
    ...profile.list,
    ...(Object.keys(profile.progress) as Id[]),
  ];
  const score = (id: Id) =>
    tastes.reduce(
      (n, key) =>
        n +
        (byId[key]?.genres.filter((t) => byId[id].genres.includes(t)).length ||
          0),
      0,
    );
  return films
    .filter((f) => !tastes.includes(f.id))
    .sort((a, b) => score(b.id) - score(a.id));
}
