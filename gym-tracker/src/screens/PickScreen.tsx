import { useState, type ReactElement } from "react";
import { useApp } from "../App";
import { Header } from "../components/common";
import { buildPicks, candidates, lastShort, latestForEx, niceDate, painEntry, sortRecentFirst, todaysFor } from "../logic";
import { newId } from "../db";
import { PARTS } from "../seed";
import type { Exercise, Part } from "../types";

// Pick today's exercises: Suggested or Same as last time, plus Edit list.
export default function PickScreen() {
  const app = useApp();
  const { data, plan } = app;
  const mode = ((app.meta("pickMode") as string) ?? "auto") === "last" ? "last" : "auto";
  const [editing, setEditing] = useState(false);
  const [addPart, setAddPart] = useState<Part | null>(null);
  const [newName, setNewName] = useState("");
  const [err, setErr] = useState("");
  const chosen = PARTS.filter((p) => plan.chosen.includes(p));
  const picks = plan.picks;

  const setPicks = (p: string[]) => app.setPlan({ ...plan, picks: p });

  async function switchMode(m: "auto" | "last") {
    if (m === mode) return;
    await app.setMeta("pickMode", m);
    await setPicks(buildPicks(data, chosen, picks, m));
  }

  function toggle(id: string) {
    setErr("");
    setPicks(picks.includes(id) ? picks.filter((x) => x !== id) : [...picks, id]);
  }

  function swap(id: string) {
    const part = data.exercises.find((x) => x.id === id)!.part;
    const order = candidates(data, part).order;
    const i0 = order.indexOf(id);
    for (let j = 1; j <= order.length; j++) {
      const c = order[(i0 + j + order.length) % order.length];
      if (c !== id && !picks.includes(c)) {
        setPicks(picks.map((x) => (x === id ? c : x)));
        return;
      }
    }
  }

  async function addOwn(p: Part) {
    const name = newName.trim();
    if (!name) {
      setErr("Type a name first");
      return;
    }
    const dup = data.exercises.find((x) => x.part === p && x.name.toLowerCase() === name.toLowerCase());
    let id = dup?.id;
    if (dup && dup.hidden) await app.saveExercise({ ...dup, hidden: false });
    if (!id) {
      const ex: Exercise = {
        id: newId(),
        name,
        part: p,
        equipmentIds: [],
        custom: true,
        ...(p === "Cardio" ? { cardio: "level" as const, main: "Heart and lungs" } : { main: "" }),
        also: "",
        hint: "",
        why: "",
      };
      await app.saveExercise(ex);
      id = ex.id;
    }
    if (!picks.includes(id)) await setPicks([...picks, id]);
    setAddPart(null);
    setNewName("");
    setErr("");
  }

  async function start() {
    if (!picks.length) {
      setErr("Pick at least one exercise");
      return;
    }
    app.reset({ name: "today" }, [{ name: "plan" }]);
  }

  const addOwnRow = (p: Part) =>
    addPart === p ? (
      <div className="addrow">
        <input autoFocus placeholder="Your exercise name" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button className="small-btn" onClick={() => addOwn(p)}>
          Add
        </button>
      </div>
    ) : (
      <button
        className="link"
        onClick={() => {
          setAddPart(p);
          setNewName("");
        }}
      >
        + Add your own
      </button>
    );

  if (editing) return <EditList chosen={chosen} onDone={() => setEditing(false)} addOwnRow={addOwnRow} />;

  return (
    <>
      <Header
        title="Pick your exercises"
        right={
          <button className="hbtn" onClick={() => setEditing(true)}>
            Edit list
          </button>
        }
      />
      <div className="kind">
        <button className={mode === "auto" ? "on" : ""} onClick={() => switchMode("auto")}>
          Suggested
        </button>
        <button className={mode === "last" ? "on" : ""} onClick={() => switchMode("last")}>
          Same as last time
        </button>
      </div>
      <p className="muted center small">
        {mode === "auto"
          ? "Mixes in exercises you haven't done for a while. Tap Swap to change one."
          : "Ticks what you did last time for each body part."}
      </p>
      {chosen.map((p) => {
        const list = sortRecentFirst(
          data,
          data.exercises.filter((e) => e.part === p && (!e.hidden || picks.includes(e.id)))
        );
        const picked = list.filter((e) => picks.includes(e.id));
        const rest = list.filter((e) => !picks.includes(e.id));
        return (
          <div key={p}>
            <div className="sec">
              <span>{p}</span>
              <span>{picked.length ? `${picked.length} picked` : ""}</span>
            </div>
            {rest.map((e) => {
              const pn = painEntry(data, e.id);
              return pn ? (
                <button key={"pain" + e.id} className="painout" onClick={() => toggle(e.id)}>
                  Left out: {e.name}, pain noted {niceDate(pn.date)}. <u>Add back</u>
                </button>
              ) : null;
            })}
            {[...picked, ...rest.filter((e) => !painEntry(data, e.id))].map((e) => {
              const on = picks.includes(e.id);
              const ls = lastShort(data, e);
              return (
                <div key={e.id} className="pickwrap">
                  <button className={"pick" + (on ? " on" : "")} onClick={() => toggle(e.id)}>
                    <span className="ck">{on ? "✓" : ""}</span>
                    <span className="mid">
                      <span className="name">{e.name}</span>
                      {e.hint && <span className="hint">{e.hint}</span>}
                      {on && !latestForEx(data, e.id) && <span className="newtag">New to you</span>}
                    </span>
                    {ls && <small>{ls}</small>}
                  </button>
                  {mode === "auto" && on && !todaysFor(data, e.id).length && (
                    <button className="swap" onClick={() => swap(e.id)}>
                      Swap
                    </button>
                  )}
                </div>
              );
            })}
            {addOwnRow(p)}
          </div>
        );
      })}
      <div className="err">{err}</div>
      <button className="start" onClick={start}>
        Start session{picks.length ? ` (${picks.length})` : ""}
      </button>
    </>
  );
}

// Rename, remove and restore exercises for the chosen body parts.
function EditList(props: { chosen: Part[]; onDone: () => void; addOwnRow: (p: Part) => ReactElement }) {
  const app = useApp();
  const { data, plan } = app;
  const [editId, setEditId] = useState<string | null>(null);
  const [val, setVal] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function saveName(ex: Exercise) {
    const v = val.trim();
    if (v && v !== ex.name) await app.saveExercise({ ...ex, name: v });
    setEditId(null);
  }
  async function removeEx(ex: Exercise) {
    if (confirmId !== ex.id) {
      setConfirmId(ex.id);
      setEditId(null);
      return;
    }
    await app.saveExercise({ ...ex, hidden: true });
    if (plan.picks.includes(ex.id) && !todaysFor(data, ex.id).length)
      await app.setPlan({ ...plan, picks: plan.picks.filter((x) => x !== ex.id) });
    setConfirmId(null);
  }

  return (
    <>
      <header>
        <h1>Edit your list</h1>
        <button className="hbtn donebtn" onClick={props.onDone}>
          Done
        </button>
      </header>
      <p className="muted small">Rename or remove exercises. Removing keeps your history, and you can restore it below.</p>
      {props.chosen.map((p) => {
        const list = data.exercises.filter((e) => e.part === p && !e.hidden).sort((a, b) => a.name.localeCompare(b.name));
        const removed = data.exercises.filter((e) => e.part === p && e.hidden);
        return (
          <div key={p}>
            <div className="sec">
              <span>{p}</span>
              <span>{list.length}</span>
            </div>
            {list.map((e) =>
              editId === e.id ? (
                <div key={e.id} className="addrow">
                  <input autoFocus value={val} onChange={(ev) => setVal(ev.target.value)} aria-label="New name" />
                  <button className="small-btn" onClick={() => saveName(e)}>
                    Save
                  </button>
                </div>
              ) : (
                <div key={e.id} className="editrow">
                  <span className="name">{e.name}</span>
                  <button
                    className="ebtn"
                    onClick={() => {
                      setEditId(e.id);
                      setVal(e.name);
                      setConfirmId(null);
                    }}
                  >
                    Rename
                  </button>
                  <button className={"ebtn rm" + (confirmId === e.id ? " confirm" : "")} onClick={() => removeEx(e)}>
                    {confirmId === e.id ? "Sure?" : "Remove"}
                  </button>
                </div>
              )
            )}
            {removed.map((e) => (
              <div key={e.id} className="editrow gone">
                <span className="name">
                  {e.name} <span className="muted small">(removed)</span>
                </span>
                <button className="ebtn" onClick={() => app.saveExercise({ ...e, hidden: false })}>
                  Restore
                </button>
              </div>
            ))}
            {props.addOwnRow(p)}
          </div>
        );
      })}
      <button className="start" onClick={props.onDone}>
        Done
      </button>
    </>
  );
}
