import { useState } from "react";
import { useApp } from "../App";
import { Header, NoteBox, useToast } from "../components/common";
import { byDateThenTime, cardioLong, hasData, kg, longDay, parseNum, total, weightLabel } from "../logic";
import type { Entry, SetKind, Stage } from "../types";

// Every past session of one exercise, newest first, with Edit and Delete.
export default function HistoryScreen({ exerciseId }: { exerciseId: string }) {
  const { data } = useApp();
  const ex = data.exercises.find((x) => x.id === exerciseId);
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useToast();
  if (!ex) return <p className="muted">That exercise couldn't be found.</p>;
  const list = data.entries
    .filter((e) => e.exerciseId === ex.id && (hasData(e) || e.note))
    .sort(byDateThenTime)
    .reverse();
  const eqName = (id: string) => data.equipment.find((q) => q.id === id)?.name ?? "";

  return (
    <>
      <Header title={ex.name} />
      <p className="muted small">History, newest first. Tap Edit to fix a typo.</p>
      <div className="toast">{toast}</div>
      {!list.length && <p className="muted">Nothing logged yet.</p>}
      {list.map((e) =>
        editId === e.id ? (
          <EditEntry
            key={e.id}
            entry={e}
            tread={ex.cardio === "tread"}
            onDone={(msg) => {
              setEditId(null);
              if (msg) setToast(msg);
            }}
          />
        ) : (
          <div key={e.id} className="card">
            <div className="hist-head">
              <span>
                {longDay(e.date)}
                {!ex.cardio && <span className="muted"> · {eqName(e.equipmentId)}</span>}
              </span>
              <button className="ebtn" onClick={() => setEditId(e.id)}>
                Edit
              </button>
            </div>
            {e.sets && <SetsList sets={e.sets} />}
            {e.stages && e.stages.length > 0 && <div>{cardioLong(e, ex)}</div>}
            <NoteBox note={e.note} label="Note" />
          </div>
        )
      )}
    </>
  );
}

function SetsList({ sets }: { sets: NonNullable<Entry["sets"]> }) {
  let n = 0;
  return (
    <>
      {sets.map((s, i) => (
        <div key={i} className="hist-set">
          <span className="setk">{s.kind === "warm" ? "Warm-up" : `Working ${++n}`}</span> {weightLabel(s)} kg
          {s.reps != null ? ` × ${s.reps}` : ""}
          {s.addOns.length > 0 && <span className="muted"> (total {kg(total(s))})</span>}
        </div>
      ))}
    </>
  );
}

type SetDraft = { kind: SetKind; w: string; r: string; addOns: number[]; at: number };

function EditEntry(props: { entry: Entry; tread: boolean; onDone: (msg?: string) => void }) {
  const app = useApp();
  const e = props.entry;
  const [sets, setSets] = useState<SetDraft[]>(
    (e.sets ?? []).map((s) => ({ kind: s.kind, w: kg(s.base), r: s.reps == null ? "" : String(s.reps), addOns: s.addOns, at: s.at }))
  );
  const [stages, setStages] = useState<Stage[]>((e.stages ?? []).map((s) => ({ ...s })));
  const [dist, setDist] = useState(e.dist ?? "");
  const [err, setErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);

  async function save() {
    if (e.sets) {
      for (const s of sets) {
        const v = parseNum(s.w);
        if (v == null || isNaN(v)) {
          setErr("Each set needs a weight, like 37.5");
          return;
        }
      }
      const out = sets.map((s) => ({
        kind: s.kind,
        base: parseNum(s.w) as number,
        addOns: s.addOns,
        reps: s.r === "" ? null : parseInt(s.r, 10),
        at: s.at,
      }));
      if (!out.length && !e.note) await app.deleteEntry(e.id);
      else await app.saveEntry({ ...e, sets: out, updatedAt: e.updatedAt });
    } else {
      const bad =
        stages.some((s) => Object.values(s).some((v) => v !== "" && v != null && isNaN(parseNum(v) as number))) ||
        (dist !== "" && isNaN(parseNum(dist) as number));
      if (bad) {
        setErr("Use numbers like 5.5 or 12");
        return;
      }
      const ok = stages.filter((s) => (parseNum(s.min) ?? 0) > 0);
      if (!ok.length && !e.note) await app.deleteEntry(e.id);
      else await app.saveEntry({ ...e, stages: ok, dist, updatedAt: e.updatedAt });
    }
    props.onDone("Changes saved");
  }

  async function deleteAll() {
    if (!confirmDel) {
      setConfirmDel(true);
      return;
    }
    await app.deleteEntry(e.id);
    props.onDone("Deleted");
  }

  const upd = (i: number, patch: Partial<SetDraft>) => {
    setErr("");
    setSets(sets.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  };

  return (
    <div className="card editing">
      <div className="hist-head">
        <span>{longDay(e.date)}</span>
      </div>
      {e.sets &&
        sets.map((s, i) => (
          <div key={i} className="edit-set">
            <button className="kindbtn" onClick={() => upd(i, { kind: s.kind === "warm" ? "work" : "warm" })}>
              {s.kind === "warm" ? "Warm-up" : "Working"}
            </button>
            <input inputMode="decimal" value={s.w} onChange={(ev) => upd(i, { w: ev.target.value })} aria-label="Weight" />
            <span className="muted">{s.addOns.length ? `+${s.addOns.map(kg).join("+")} kg` : "kg"}</span>
            <input
              inputMode="numeric"
              value={s.r}
              placeholder="–"
              onChange={(ev) => upd(i, { r: ev.target.value.replace(/\D/g, "") })}
              aria-label="Reps"
            />
            <span className="muted">reps</span>
            <button className="x" onClick={() => setSets(sets.filter((_, j) => j !== i))} aria-label="Remove set">
              ×
            </button>
          </div>
        ))}
      {e.stages &&
        stages.map((s, i) => (
          <div key={i} className="edit-set">
            <span className="muted">Stage {i + 1}</span>
            <input
              inputMode="decimal"
              value={s.min}
              onChange={(ev) => setStages(stages.map((x, j) => (j === i ? { ...x, min: ev.target.value } : x)))}
              aria-label="Minutes"
            />
            <span className="muted">min</span>
            {props.tread ? (
              <>
                <input
                  inputMode="decimal"
                  value={s.speed ?? ""}
                  onChange={(ev) => setStages(stages.map((x, j) => (j === i ? { ...x, speed: ev.target.value } : x)))}
                  aria-label="Speed"
                />
                <span className="muted">km/h</span>
                <input
                  inputMode="decimal"
                  value={s.incline ?? ""}
                  onChange={(ev) => setStages(stages.map((x, j) => (j === i ? { ...x, incline: ev.target.value } : x)))}
                  aria-label="Incline"
                />
                <span className="muted">%</span>
              </>
            ) : (
              <>
                <input
                  inputMode="decimal"
                  value={s.level ?? ""}
                  onChange={(ev) => setStages(stages.map((x, j) => (j === i ? { ...x, level: ev.target.value } : x)))}
                  aria-label="Level"
                />
                <span className="muted">level</span>
              </>
            )}
          </div>
        ))}
      {e.stages && (
        <div className="edit-set">
          <span className="muted">Distance</span>
          <input inputMode="decimal" value={dist} onChange={(ev) => setDist(ev.target.value)} aria-label="Distance" />
        </div>
      )}
      <div className="err">{err}</div>
      <div className="note-actions">
        <button className="small-btn" onClick={save}>
          Save
        </button>
        <button className="small-btn ghost" onClick={() => props.onDone()}>
          Cancel
        </button>
      </div>
      <button className={"removebtn" + (confirmDel ? " confirm" : "")} onClick={deleteAll}>
        {confirmDel ? "Tap again to delete this day's entry" : "Delete this day's entry"}
      </button>
    </div>
  );
}
