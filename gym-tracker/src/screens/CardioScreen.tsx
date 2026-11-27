import { useState } from "react";
import { useApp } from "../App";
import { ExerciseTitle, NoteBox, NoteEditor, RemoveExercise, WorksBox, useToast } from "../components/common";
import { newId } from "../db";
import { cardioLong, distUnit, kg, lastEntry, minutes, niceDate, parseNum, todayKey } from "../logic";
import { CARDIO_TAGS } from "../seed";
import type { Entry, Note, Stage } from "../types";

// Cardio: one or more stages (time + speed/incline, or time + level).
export default function CardioScreen({ exerciseId }: { exerciseId: string }) {
  const app = useApp();
  const { data } = app;
  const ex = data.exercises.find((x) => x.id === exerciseId);
  const tread = ex?.cardio === "tread";
  const blank = (): Stage => (tread ? { min: "", speed: "", incline: "" } : { min: "", level: "" });
  const last = ex ? lastEntry(data, ex.id, ex.id) : null;
  const [stages, setStages] = useState<Stage[]>(() => (last?.stages?.length ? last.stages.map((s) => ({ ...s })) : [blank()]));
  const [dist, setDist] = useState("");
  const [err, setErr] = useState("");
  const [toast, setToast] = useToast();
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!ex) return <p className="muted">That machine couldn't be found.</p>;
  const exercise = ex;
  const today = todayKey();
  const todays = data.entries
    .filter((e) => e.exerciseId === exercise.id && e.date === today)
    .sort((a, b) => a.updatedAt - b.updatedAt);
  const sessions = todays.filter((e) => e.stages?.length);
  const noteEntry = todays[todays.length - 1] ?? null;

  const setField = (i: number, f: keyof Stage, v: string) => {
    setErr("");
    setStages(stages.map((s, j) => (j === i ? { ...s, [f]: v } : s)));
  };

  async function save() {
    if (saving) return;
    const ok = stages.filter((s) => (parseNum(s.min) ?? 0) > 0);
    if (!ok.length) {
      setErr("Enter how many minutes");
      return;
    }
    const bad = stages.some((s) => Object.values(s).some((v) => v !== "" && v != null && isNaN(parseNum(v) as number)));
    if (bad || (dist !== "" && isNaN(parseNum(dist) as number))) {
      setErr("Use numbers like 5.5 or 12");
      return;
    }
    const clean = ok.map((s) => {
      const c: Stage = { min: s.min.replace(",", ".") };
      if (tread) {
        c.speed = (s.speed ?? "").replace(",", ".");
        c.incline = (s.incline ?? "").replace(",", ".");
      } else c.level = (s.level ?? "").replace(",", ".");
      return c;
    });
    setSaving(true);
    try {
      // A note written before the session joins it.
      const noteOnly = todays.find((e) => !e.stages?.length);
      const entry: Entry = {
        id: noteOnly?.id ?? newId(),
        date: today,
        exerciseId: exercise.id,
        equipmentId: exercise.id,
        stages: clean,
        dist: dist.replace(",", "."),
        note: noteOnly?.note ?? null,
        updatedAt: Date.now(),
      };
      await app.saveEntry(entry);
      if (!app.plan.picks.includes(exercise.id) && app.plan.chosen.length)
        await app.setPlan({
          chosen: app.plan.chosen.includes("Cardio") ? app.plan.chosen : [...app.plan.chosen, "Cardio"],
          picks: [...app.plan.picks, exercise.id],
        });
      setDist("");
      setErr("");
      setToast("Session saved");
    } catch {
      setErr("Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function del(id: string) {
    if (confirmDel !== id) {
      setConfirmDel(id);
      return;
    }
    setConfirmDel(null);
    await app.deleteEntry(id);
    setToast("Session deleted");
  }

  async function saveNote(note: Note | null) {
    if (noteEntry) {
      if (!note && !noteEntry.stages?.length) await app.deleteEntry(noteEntry.id);
      else await app.saveEntry({ ...noteEntry, note, updatedAt: Date.now() });
    } else if (note) {
      await app.saveEntry({ id: newId(), date: today, exerciseId: exercise.id, equipmentId: exercise.id, note, updatedAt: Date.now() });
    }
    setToast(note ? "Note saved" : "Note removed");
  }

  const field = (i: number, f: keyof Stage, label: string, v: string | undefined) => (
    <div className="sfield">
      <input inputMode="decimal" placeholder="–" value={v ?? ""} onChange={(e) => setField(i, f, e.target.value)} aria-label={label} />
      <span>{label}</span>
    </div>
  );

  return (
    <>
      <ExerciseTitle ex={exercise} />
      <WorksBox ex={exercise} />
      <div className="card">
        {last ? (
          <>
            <div className="last-head">Last time · {niceDate(last.date)}</div>
            <div className="last-main small-main">{cardioLong(last, exercise)}</div>
            {(last.stages?.length ?? 0) > 1 && (
              <div className="last-sets">
                {last.stages!.map((s, i) => (
                  <div key={i}>
                    Stage {i + 1}: {s.min} min
                    {tread ? `${s.speed ? ` at ${s.speed} km/h` : ""}${s.incline ? `, ${s.incline}%` : ""}` : s.level ? ` at level ${s.level}` : ""}
                  </div>
                ))}
              </div>
            )}
            <NoteBox note={last.note} label="Your note from last time" />
          </>
        ) : (
          <>
            <div className="last-head">No history yet</div>
            <div className="last-sets">Fill in the numbers from the machine's screen.</div>
          </>
        )}
      </div>

      {stages.map((s, i) => (
        <div key={i} className="stage">
          <div className="stage-head">
            <span>Stage {i + 1}</span>
            {stages.length > 1 && (
              <button className="x" onClick={() => setStages(stages.filter((_, j) => j !== i))} aria-label="Remove stage">
                ×
              </button>
            )}
          </div>
          <div className={"sgrid " + (tread ? "c3" : "c2")}>
            {field(i, "min", "min", s.min)}
            {tread ? (
              <>
                {field(i, "speed", "km/h", s.speed)}
                {field(i, "incline", "% incline", s.incline)}
              </>
            ) : (
              field(i, "level", "level", s.level)
            )}
          </div>
        </div>
      ))}
      <button className="link" onClick={() => setStages([...stages, { ...stages[stages.length - 1], min: "" }])}>
        + Change {tread ? "speed or incline" : "level"}
      </button>
      <div className="optrow">
        <input inputMode="decimal" placeholder="–" value={dist} onChange={(e) => setDist(e.target.value)} aria-label="Distance" />
        <span className="muted">{distUnit(exercise) === "km" ? "km" : "metres"} (optional)</span>
      </div>
      <div className="total">Total {kg(minutes(stages))} min</div>
      <div className="err">{err}</div>
      <button className="save" onClick={save} disabled={saving}>
        Save session
      </button>
      <div className="toast">{toast}</div>

      {sessions.length > 0 && (
        <>
          <div className="label">Today</div>
          <div className="card">
            {sessions.map((e) => (
              <div key={e.id} className="set">
                <span>{cardioLong(e, exercise)}</span>
                <button className={"x" + (confirmDel === e.id ? " confirm" : "")} onClick={() => del(e.id)} aria-label="Delete session">
                  {confirmDel === e.id ? "Delete?" : "×"}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      <NoteEditor note={noteEntry?.note ?? null} tags={CARDIO_TAGS} onSave={saveNote} />
      <RemoveExercise ex={exercise} />
    </>
  );
}
