import { useEffect, useState, type ReactNode } from "react";
import { useApp } from "../App";
import { todayKey } from "../logic";
import { PAIN_TAG } from "../seed";
import type { Exercise, Note } from "../types";

export function Header(props: { title: ReactNode; right?: ReactNode }) {
  const { canGoBack, back } = useApp();
  return (
    <header>
      {canGoBack && (
        <button className="back" onClick={back} aria-label="Back">
          ‹
        </button>
      )}
      <h1>{props.title}</h1>
      {props.right}
    </header>
  );
}

// A short green message that fades after a moment.
export function useToast(): [string, (m: string) => void] {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 1800);
    return () => clearTimeout(t);
  }, [msg]);
  return [msg, setMsg];
}

export function NoteBox(props: { note: Note | null; label: string }) {
  const n = props.note;
  if (!n) return null;
  const pain = n.tags.includes(PAIN_TAG);
  return (
    <div className={"nextnote" + (pain ? " pain" : "")}>
      <div className="t">{props.label}</div>
      {n.tags.map((t) => (
        <span key={t} className={"tag" + (t === PAIN_TAG ? " pain" : "")}>
          {t}
        </span>
      ))}
      {n.text && <div>{n.text}</div>}
    </div>
  );
}

// "+ Add note for next time" that opens into tags + a text box.
export function NoteEditor(props: { note: Note | null; tags: string[]; onSave: (n: Note | null) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [tags, setTags] = useState<string[]>(props.note?.tags ?? []);
  const [text, setText] = useState(props.note?.text ?? "");
  const [err, setErr] = useState("");

  if (!open) {
    const n = props.note;
    return (
      <button
        className="link"
        onClick={() => {
          setTags(n?.tags ?? []);
          setText(n?.text ?? "");
          setOpen(true);
        }}
      >
        {n ? `Edit note (${[...n.tags, ...(n.text ? [n.text] : [])].join(", ")})` : "+ Add note for next time"}
      </button>
    );
  }
  return (
    <div className="card">
      <div className="chips">
        {props.tags.map((t) => (
          <button
            key={t}
            className={"chip" + (t === PAIN_TAG ? " pain" : "") + (tags.includes(t) ? " on" : "")}
            onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}
          >
            {t}
          </button>
        ))}
      </div>
      <textarea placeholder="Anything for next time (optional)" value={text} onChange={(e) => setText(e.target.value)} />
      {err && <div className="err">{err}</div>}
      <div className="note-actions">
        <button
          className="small-btn"
          onClick={async () => {
            const note = tags.length || text.trim() ? { tags, text: text.trim() } : null;
            try {
              await props.onSave(note);
              setOpen(false);
            } catch (e) {
              setErr(e instanceof Error ? e.message : "Couldn't save. Try again.");
            }
          }}
        >
          Save note
        </button>
        <button className="small-btn ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// "Main / Also" muscles box with an optional "Why?".
export function WorksBox({ ex }: { ex: Exercise }) {
  const [open, setOpen] = useState(false);
  if (!ex.main) {
    return (
      <div className="works">
        <span className="muted">Your own exercise. Choosing which muscles it works comes later.</span>
      </div>
    );
  }
  return (
    <button className="works" onClick={() => setOpen(!open)}>
      <div>
        <b>Main:</b> {ex.main}
      </div>
      {ex.also && (
        <div>
          <b>Also:</b> {ex.also}
        </div>
      )}
      {ex.why && (open ? <div className="why">{ex.why}</div> : <div className="more">Why?</div>)}
    </button>
  );
}

// Exercise title with Rename and History buttons.
export function ExerciseTitle({ ex }: { ex: Exercise }) {
  const { saveExercise, go } = useApp();
  const [renaming, setRenaming] = useState(false);
  const [val, setVal] = useState(ex.name);
  if (renaming) {
    return (
      <header>
        <div className="addrow grow">
          <input autoFocus value={val} onChange={(e) => setVal(e.target.value)} aria-label="Exercise name" />
          <button
            className="small-btn"
            onClick={async () => {
              const v = val.trim();
              if (v && v !== ex.name) await saveExercise({ ...ex, name: v });
              setRenaming(false);
            }}
          >
            Save
          </button>
        </div>
      </header>
    );
  }
  return (
    <>
      <Header
        title={ex.name}
        right={
          <button
            className="hbtn"
            onClick={() => {
              setVal(ex.name);
              setRenaming(true);
            }}
          >
            Rename
          </button>
        }
      />
      <div className="subbar">
        <button className="link inline" onClick={() => go({ name: "history", exerciseId: ex.id })}>
          History
        </button>
      </div>
    </>
  );
}

// Two-tap "Remove this exercise" at the bottom of an exercise screen.
export function RemoveExercise({ ex }: { ex: Exercise }) {
  const { saveExercise, plan, setPlan, back, data } = useApp();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <button
        className={"removebtn" + (confirm ? " confirm" : "")}
        onClick={async () => {
          if (!confirm) {
            setConfirm(true);
            return;
          }
          await saveExercise({ ...ex, hidden: true });
          const loggedToday = data.entries.some((e) => e.exerciseId === ex.id && e.date === todayKey());
          if (plan.picks.includes(ex.id) && !loggedToday) await setPlan({ ...plan, picks: plan.picks.filter((x) => x !== ex.id) });
          back();
        }}
      >
        {confirm ? "Tap again to remove from your lists" : "Remove this exercise"}
      </button>
      {confirm && <p className="muted center small">Your history is kept. You can restore it later.</p>}
    </>
  );
}
