import { useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { blank, type Profile, type Action } from "@/lib/library";
import { Dialog } from "./dialog";

export function Avatar({ index }: { index: number }) {
  return (
    <svg className={"avatar a" + index} viewBox="0 0 40 40" aria-hidden="true">
      <g fill="#fff">
        <circle cx="11" cy="14" r="2.15" />
        <circle cx="29" cy="14" r="2.15" />
      </g>
      <path
        d={index % 2 ? "M10 23q10 11 20 0" : "M11 24Q24 31 32 21"}
        fill="none"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
type Props = {
  profiles: Profile[];
  active: string;
  choose: (id: string) => void;
  dispatch: (a: Action) => void;
  close: () => void;
};
export function Profiles({ profiles, active, choose, dispatch, close }: Props) {
  const [edit, setEdit] = useState<Profile | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "clear" | null>(null);
  const isNew = edit && !profiles.some((p) => p.id === edit.id);
  const select = (id: string) => {
    choose(id);
    close();
  };
  const duplicate =
    edit &&
    profiles.some(
      (p) =>
        p.id !== edit.id &&
        p.name.toLowerCase() === edit.name.trim().toLowerCase(),
    );
  return (
    <Dialog label="Manage Profiles" close={close} variant="profiles">
      {edit ? (
        confirm ? (
          <section>
            <h2>
              {confirm === "delete"
                ? "Delete " + edit.name + "?"
                : "Clear viewing history?"}
            </h2>
            <p>
              {confirm === "delete"
                ? "This removes the profile, its list and all viewing history."
                : "All progress will be removed from this profile."}
            </p>
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  dispatch({ type: confirm, profile: edit.id });
                  if (confirm === "delete" && active === edit.id)
                    choose("main");
                  setConfirm(null);
                  setEdit(null);
                }}
              >
                {confirm === "delete" ? "Delete" : "Clear history"}
              </button>
              <button className="secondary" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </div>
          </section>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (duplicate || !edit.name.trim()) return;
              dispatch({
                type: isNew ? "create" : "rename",
                profile: edit.id,
                name: edit.name.trim(),
                avatar: edit.avatar,
              });
              if (isNew) select(edit.id);
              else setEdit(null);
            }}
          >
            <h2>{isNew ? "Add Profile" : "Edit Profile"}</h2>
            <label>
              Profile name
              <input
                value={edit.name}
                placeholder="Name"
                maxLength={24}
                required
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </label>
            {duplicate && <p role="alert">This name is already taken.</p>}
            <div className="avatars">
              {Array.from({ length: 6 }, (_, i) => (
                <button
                  type="button"
                  key={i}
                  aria-label={"Avatar " + (i + 1)}
                  aria-pressed={i === edit.avatar}
                  onClick={() => setEdit({ ...edit, avatar: i })}
                >
                  <Avatar index={i} />
                </button>
              ))}
            </div>
            <div className="actions">
              <button
                className="primary"
                disabled={!edit.name.trim() || !!duplicate}
              >
                Save
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setEdit(null)}
              >
                Cancel
              </button>
            </div>
            {!isNew && (
              <div className="destructive">
                <button type="button" onClick={() => setConfirm("clear")}>
                  Clear viewing history
                </button>
                {edit.id !== "main" && (
                  <button type="button" onClick={() => setConfirm("delete")}>
                    <Trash2 size={16} /> Delete profile
                  </button>
                )}
              </div>
            )}
          </form>
        )
      ) : (
        <section>
          <h2>Manage Profiles</h2>
          {profiles.map((p) => (
            <div key={p.id} className="profile-line">
              <button onClick={() => select(p.id)}>
                <Avatar index={p.avatar} />
                {p.name}
                {p.id === active && <Check size={18} />}
              </button>
              <button aria-label={"Edit " + p.name} onClick={() => setEdit(p)}>
                <Pencil size={18} />
              </button>
            </div>
          ))}
          {profiles.length < 5 && (
            <button
              className="secondary add-user"
              onClick={() =>
                setEdit(blank(crypto.randomUUID(), "", profiles.length))
              }
            >
              <Plus />
              Add Profile
            </button>
          )}
        </section>
      )}
    </Dialog>
  );
}
