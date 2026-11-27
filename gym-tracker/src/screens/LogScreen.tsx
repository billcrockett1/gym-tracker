import { useState } from "react";
import { useApp } from "../App";
import { ExerciseTitle, NoteBox, NoteEditor, RemoveExercise, WorksBox, useToast } from "../components/common";
import { newId } from "../db";
import {
  kg,
  lastEntry,
  niceDate,
  parseNum,
  readyToGoUp,
  setsLine,
  todayEntry,
  todayKey,
  total,
  warmSets,
  weightLabel,
  workSets,
} from "../logic";
import { NOTE_TAGS, TOP_REPS, WORK_SETS } from "../seed";
import type { AllData, Entry, Equipment, SetKind, SetRec } from "../types";

type Fill = { w: string; r: string; addOns: number[] };

// Weight/reps to start from: today's last set of that kind, else last time's.
function fillFor(data: AllData, exId: string, eqId: string | null, kind: SetKind): Fill {
  if (!eqId) return { w: "", r: "", addOns: [] };
  const t = todayEntry(data, exId, eqId);
  const l = lastEntry(data, exId, eqId);
  const pick = (e: Entry | null) => {
    const s = kind === "warm" ? warmSets(e) : workSets(e);
    return s.length ? s : null;
  };
  let src: SetRec | undefined;
  const tt = pick(t);
  if (tt) src = tt[tt.length - 1];
  else {
    const ll = pick(l);
    if (ll) src = ll[0];
    else if (t?.sets?.length) src = t.sets[t.sets.length - 1];
  }
  return src ? { w: kg(src.base), r: src.reps != null ? String(src.reps) : "", addOns: [...src.addOns] } : { w: "", r: "", addOns: [] };
}

// Warm-up first, unless you've already started or you skipped it last time.
function autoKind(data: AllData, exId: string, eqId: string | null): SetKind {
  if (!eqId) return "warm";
  const t = todayEntry(data, exId, eqId);
  if (t?.sets?.length) return "work";
  const l = lastEntry(data, exId, eqId);
  return l && !warmSets(l).length ? "work" : "warm";
}

export default function LogScreen(props: { exerciseId: string; startEquipmentId?: string }) {
  const app = useApp();
  const { data } = app;
  const ex = data.exercises.find((x) => x.id === props.exerciseId);

  function startEq(): string | null {
    if (props.startEquipmentId) return props.startEquipmentId;
    const m = app.meta("lastEquip:" + props.exerciseId) as string | undefined;
    if (m && data.equipment.some((q) => q.id === m)) return m;
    const used = data.entries
      .filter((e) => e.exerciseId === props.exerciseId && e.sets?.length)
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (used) return used.equipmentId;
    return ex?.equipmentIds[0] ?? null;
  }

  const [eqId, setEqId] = useState<string | null>(startEq);
  const [kind, setKind] = useState<SetKind>(() => autoKind(data, props.exerciseId, eqId));
  const [fill] = useState(() => fillFor(data, props.exerciseId, eqId, kind));
  const [w, setW] = useState(fill.w);
  const [r, setR] = useState(fill.r);
  const [addOns, setAddOns] = useState<number[]>(fill.addOns);
  const [err, setErr] = useState("");
  const [toast, setToast] = useToast();
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [showAllEq, setShowAllEq] = useState(false);
  const [addingEq, setAddingEq] = useState(false);
  const [newEq, setNewEq] = useState("");
  const [addingAo, setAddingAo] = useState(false);
  const [aoVal, setAoVal] = useState("");
  const [setupEdit, setSetupEdit] = useState(false);
  const [setupVal, setSetupVal] = useState("");

  if (!ex) return <p className="muted">That exercise couldn't be found.</p>;
  const exercise = ex;

  const equipment = data.equipment.find((q) => q.id === eqId) ?? null;
  const today = eqId ? todayEntry(data, exercise.id, eqId) : null;
  const last = eqId ? lastEntry(data, exercise.id, eqId) : null;
  const setupKey = `setup:${exercise.id}|${eqId}`;
  const setup = eqId ? (app.meta(setupKey) as string | undefined) : undefined;

  function applyFill(id: string | null, k: SetKind) {
    const f = fillFor(data, exercise.id, id, k);
    setW(f.w);
    setR(f.r);
    setAddOns(f.addOns);
  }

  function chooseEq(id: string) {
    if (id === eqId) return;
    const k = autoKind(data, exercise.id, id);
    setEqId(id);
    setKind(k);
    applyFill(id, k);
    setErr("");
    setConfirmDel(null);
    setAddingAo(false);
    setSetupEdit(false);
    app.setMeta("lastEquip:" + exercise.id, id).catch(() => {});
  }

  // Equipment chips: suggested + used before + current. "Other…" shows the rest.
  const strengthEquip = [...data.equipment].sort((a, b) => a.createdAt - b.createdAt);
  const used = new Set(data.entries.filter((e) => e.exerciseId === exercise.id).map((e) => e.equipmentId));
  const showAll = showAllEq || !exercise.equipmentIds.length;
  const chips = strengthEquip.filter((q) => showAll || exercise.equipmentIds.includes(q.id) || used.has(q.id) || q.id === eqId);
  const hidden = strengthEquip.length - chips.length;

  async function addEquipment() {
    const name = newEq.trim();
    if (!name) {
      setErr("Enter the equipment name");
      return;
    }
    const existing = data.equipment.find((q) => q.name.toLowerCase() === name.toLowerCase());
    let id = existing?.id;
    if (!id) {
      const eq: Equipment = { id: newId(), name, addOns: [], createdAt: Date.now() };
      await app.saveEquipment(eq);
      id = eq.id;
    }
    if (!exercise.equipmentIds.includes(id)) await app.saveExercise({ ...exercise, equipmentIds: [...exercise.equipmentIds, id] });
    setAddingEq(false);
    setNewEq("");
    chooseEq(id);
  }

  async function addAddOn() {
    const v = parseNum(aoVal);
    if (v == null || isNaN(v) || v <= 0) {
      setErr("Use a number like 0.625");
      return;
    }
    if (!equipment) return;
    if (!equipment.addOns.includes(v))
      await app.saveEquipment({ ...equipment, addOns: [...equipment.addOns, v].sort((a, b) => a - b) });
    if (!addOns.includes(v)) setAddOns([...addOns, v]);
    setAddingAo(false);
    setAoVal("");
    setErr("");
  }

  function step(field: "w" | "r", dir: number) {
    setErr("");
    if (field === "w") {
      const v = parseNum(w);
      setW(kg(Math.max(0, (v == null || isNaN(v) ? 0 : v) + dir)));
    } else {
      const n = Math.max(0, (parseInt(r || "0", 10) || 0) + dir);
      setR(n ? String(n) : "");
    }
  }

  function switchKind(k: SetKind) {
    if (k === kind) return;
    setKind(k);
    applyFill(eqId, k);
    setErr("");
  }

  async function saveSet() {
    if (saving) return;
    if (!eqId) {
      setErr("Choose the equipment first");
      return;
    }
    const v = parseNum(w);
    if (v == null) {
      setErr("Enter a weight first");
      return;
    }
    if (isNaN(v)) {
      setErr("Use a number like 37.5 or 0.625");
      return;
    }
    const set: SetRec = {
      kind,
      base: v,
      addOns: [...addOns].sort((a, b) => a - b),
      reps: r === "" ? null : parseInt(r, 10),
      at: Date.now(),
    };
    const entry: Entry = today
      ? { ...today, sets: [...(today.sets ?? []), set], updatedAt: Date.now() }
      : { id: newId(), date: todayKey(), exerciseId: exercise.id, equipmentId: eqId, sets: [set], note: null, updatedAt: Date.now() };
    setSaving(true);
    try {
      await app.saveEntry(entry);
      if (!exercise.equipmentIds.includes(eqId))
        await app.saveExercise({ ...exercise, equipmentIds: [...exercise.equipmentIds, eqId] });
      if (app.meta("lastEquip:" + exercise.id) !== eqId) await app.setMeta("lastEquip:" + exercise.id, eqId);
      if (!app.plan.picks.includes(exercise.id) && app.plan.chosen.length)
        await app.setPlan({
          chosen: app.plan.chosen.includes(exercise.part) ? app.plan.chosen : [...app.plan.chosen, exercise.part],
          picks: [...app.plan.picks, exercise.id],
        });
      setErr("");
      setConfirmDel(null);
      if (kind === "warm") {
        setKind("work");
        const f = fillFor({ ...data, entries: [...data.entries.filter((x) => x.id !== entry.id), entry] }, exercise.id, eqId, "work");
        setW(f.w || kg(v));
        setR(f.r);
        setAddOns(f.addOns);
        setToast("Warm-up saved");
      } else {
        const n = workSets(entry).length;
        setW(kg(v));
        setToast(n <= WORK_SETS ? `Working set ${n} saved${n === WORK_SETS ? " · exercise done" : ""}` : "Extra set saved");
      }
    } catch {
      setErr("Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSet(i: number) {
    if (!today?.sets) return;
    if (confirmDel !== i) {
      setConfirmDel(i);
      return;
    }
    setConfirmDel(null);
    const sets = today.sets.filter((_, j) => j !== i);
    try {
      if (!sets.length && !today.note) await app.deleteEntry(today.id);
      else await app.saveEntry({ ...today, sets, updatedAt: Date.now() });
      setToast("Set deleted");
    } catch {
      setErr("Couldn't delete. Try again.");
    }
  }

  async function saveNote(note: Entry["note"]) {
    if (!eqId) throw new Error("Choose the equipment first");
    if (today) {
      if (!note && !today.sets?.length) await app.deleteEntry(today.id);
      else await app.saveEntry({ ...today, note, updatedAt: Date.now() });
    } else if (note) {
      await app.saveEntry({ id: newId(), date: todayKey(), exerciseId: exercise.id, equipmentId: eqId, sets: [], note, updatedAt: Date.now() });
    }
    setToast(note ? "Note saved" : "Note removed");
  }

  const base = parseNum(w);
  const totalLine =
    base != null && !isNaN(base) && addOns.length
      ? `${kg(base)} + ${addOns.map(kg).join(" + ")} = ${kg(addOns.reduce((t, a) => t + a, base))} kg`
      : "";
  const workDone = workSets(today).length;
  const saveLabel = kind === "warm" ? "Save warm-up" : workDone + 1 <= WORK_SETS ? `Save working set ${workDone + 1}` : "Save extra set";
  const aoChips = Array.from(new Set([...(equipment?.addOns ?? []), ...addOns])).sort((a, b) => a - b);
  let workN = 0;

  return (
    <>
      <ExerciseTitle ex={exercise} />
      <WorksBox ex={exercise} />

      <div className="chips eq-chips">
        {chips.map((q) => (
          <button key={q.id} className={"chip" + (q.id === eqId ? " on" : "")} onClick={() => chooseEq(q.id)}>
            {q.name}
          </button>
        ))}
        {!showAll && hidden > 0 && (
          <button className="chip" onClick={() => setShowAllEq(true)}>
            Other…
          </button>
        )}
        <button
          className="chip"
          onClick={() => {
            setAddingEq(!addingEq);
            setNewEq("");
            setErr("");
          }}
        >
          + New
        </button>
      </div>
      {addingEq && (
        <div className="addrow">
          <input autoFocus placeholder="Machine or equipment name" value={newEq} onChange={(e) => setNewEq(e.target.value)} />
          <button className="small-btn" onClick={addEquipment}>
            Add
          </button>
        </div>
      )}

      {equipment &&
        (setupEdit ? (
          <div className="addrow">
            <input
              autoFocus
              placeholder="Seat, pulley height, e.g. 2 from top"
              value={setupVal}
              onChange={(e) => setSetupVal(e.target.value)}
            />
            <button
              className="small-btn"
              onClick={async () => {
                await app.setMeta(setupKey, setupVal.trim() || null);
                setSetupEdit(false);
                setToast(setupVal.trim() ? "Setup saved" : "Setup removed");
              }}
            >
              Save
            </button>
          </div>
        ) : setup ? (
          <button
            className="setup"
            onClick={() => {
              setSetupVal(setup);
              setSetupEdit(true);
            }}
          >
            <span className="muted">Setup:</span> {setup} <span className="ed">Edit</span>
          </button>
        ) : (
          <button
            className="link tight"
            onClick={() => {
              setSetupVal("");
              setSetupEdit(true);
            }}
          >
            + Add setup (seat, pulley height…)
          </button>
        ))}

      <div className="card">
        {!equipment ? (
          <>
            <div className="last-head">Which equipment are you using?</div>
            <div className="last-sets">Tap it above. If it's not there, tap + New.</div>
          </>
        ) : last ? (
          <>
            <div className="last-head">
              Last time · {niceDate(last.date)} · {equipment.name}
            </div>
            {warmSets(last).length > 0 && (
              <div className="lt-row warm">
                <span className="k">Warm-up</span>
                <span className="v">{setsLine(warmSets(last))}</span>
              </div>
            )}
            {workSets(last).length > 0 && (
              <div className="lt-row">
                <span className="k">Working</span>
                <span className="v">{setsLine(workSets(last))}</span>
              </div>
            )}
            {workSets(last)[0]?.addOns.length > 0 && (
              <div className="last-sets">Working total {kg(total(workSets(last)[0]))} kg</div>
            )}
            {readyToGoUp(last) && (
              <div className="goup">You hit {TOP_REPS}+ on both working sets last time. Try a bit heavier.</div>
            )}
            <NoteBox note={last.note} label="Your note from last time" />
          </>
        ) : (
          <>
            <div className="last-head">No history on {equipment.name} yet</div>
            <div className="last-sets">Enter your {kind === "warm" ? "warm-up" : "working"} weight to start.</div>
          </>
        )}
      </div>

      <div className="kind">
        <button className={kind === "warm" ? "on" : ""} onClick={() => switchKind("warm")}>
          Warm-up
        </button>
        <button className={kind === "work" ? "on" : ""} onClick={() => switchKind("work")}>
          Working
        </button>
      </div>

      <div className="stepper">
        <button onClick={() => step("w", -1)} aria-label="Less weight">
          −
        </button>
        <div className="field">
          <input
            inputMode="decimal"
            placeholder="0"
            value={w}
            onChange={(e) => {
              setW(e.target.value);
              setErr("");
            }}
            onFocus={(e) => e.target.select()}
            autoComplete="off"
            aria-label="Weight in kg"
          />
          <span className="unit">kg</span>
        </div>
        <button onClick={() => step("w", 1)} aria-label="More weight">
          +
        </button>
      </div>

      {equipment && (
        <div className="chips addon-chips">
          {aoChips.map((a) => (
            <button
              key={a}
              className={"chip" + (addOns.includes(a) ? " on" : "")}
              onClick={() => setAddOns(addOns.includes(a) ? addOns.filter((x) => x !== a) : [...addOns, a])}
            >
              +{kg(a)}
            </button>
          ))}
          <button
            className="chip"
            onClick={() => {
              setAddingAo(!addingAo);
              setAoVal("");
            }}
          >
            + Add-on
          </button>
        </div>
      )}
      {addingAo && (
        <div className="addrow">
          <input
            autoFocus
            inputMode="decimal"
            placeholder="Add-on weight, like 0.625"
            value={aoVal}
            onChange={(e) => {
              setAoVal(e.target.value);
              setErr("");
            }}
          />
          <button className="small-btn" onClick={addAddOn}>
            Add
          </button>
        </div>
      )}
      <div className="total">{totalLine}</div>

      <div className="stepper">
        <button onClick={() => step("r", -1)} aria-label="Fewer reps">
          −
        </button>
        <div className="field">
          <input
            inputMode="numeric"
            placeholder="–"
            value={r}
            onChange={(e) => {
              setR(e.target.value.replace(/\D/g, ""));
              setErr("");
            }}
            onFocus={(e) => e.target.select()}
            autoComplete="off"
            aria-label="Reps"
          />
          <span className="unit">reps</span>
        </div>
        <button onClick={() => step("r", 1)} aria-label="More reps">
          +
        </button>
      </div>

      <div className="err">{err}</div>
      <button className="save" onClick={saveSet} disabled={saving}>
        {saveLabel}
      </button>
      <div className="toast">{toast}</div>

      {today?.sets && today.sets.length > 0 && (
        <>
          <div className="label">Today</div>
          <div className="card">
            {today.sets.map((s, i) => {
              const tag = s.kind === "warm" ? "Warm-up" : `Working ${++workN}`;
              return (
                <div key={s.at + "-" + i} className="set">
                  <span>
                    <span className="setk">{tag}</span> {weightLabel(s)} kg{s.reps != null ? ` × ${s.reps}` : ""}
                    {s.addOns.length > 0 && <span className="muted"> (total {kg(total(s))})</span>}
                  </span>
                  <button className={"x" + (confirmDel === i ? " confirm" : "")} onClick={() => deleteSet(i)} aria-label="Delete set">
                    {confirmDel === i ? "Delete?" : "×"}
                  </button>
                </div>
              );
            })}
          </div>
          {workDone >= WORK_SETS && <p className="muted center">✓ Exercise done. Extra sets are fine.</p>}
        </>
      )}

      <NoteEditor key={eqId ?? "none"} note={today?.note ?? null} tags={NOTE_TAGS} onSave={saveNote} />
      <RemoveExercise ex={exercise} />
    </>
  );
}
