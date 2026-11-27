import { useState } from "react";
import { useApp } from "../App";
import { Header } from "../components/common";
import ExRow from "../components/ExRow";
import { newId } from "../db";
import { sortRecentFirst } from "../logic";
import type { Exercise, Part } from "../types";

// One body part's exercises, with search, add and restore.
export default function ListScreen({ part }: { part: Part }) {
  const app = useApp();
  const { data } = app;
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [showRemoved, setShowRemoved] = useState(false);
  const [err, setErr] = useState("");
  const query = q.trim().toLowerCase();
  const list = sortRecentFirst(
    data,
    data.exercises.filter((e) => e.part === part && !e.hidden && e.name.toLowerCase().includes(query))
  );
  const removed = data.exercises.filter((e) => e.part === part && e.hidden);
  const isCardio = part === "Cardio";

  async function add() {
    const n = name.trim();
    if (!n) {
      setErr("Enter a name first");
      return;
    }
    const ex: Exercise = {
      id: newId(),
      name: n,
      part,
      equipmentIds: [],
      custom: true,
      ...(isCardio ? { cardio: "level" as const, main: "Heart and lungs" } : { main: "" }),
      also: "",
      hint: "",
      why: "",
    };
    await app.saveExercise(ex);
    app.go(isCardio ? { name: "cardio", exerciseId: ex.id } : { name: "log", exerciseId: ex.id });
  }

  return (
    <>
      <Header title={part} />
      {!isCardio && (
        <input className="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      )}
      <div className="gap" />
      {list.map((e) => (
        <ExRow key={e.id} ex={e} />
      ))}
      {!list.length && <p className="muted">No match. Add it below.</p>}
      {adding ? (
        <>
          <div className="addrow">
            <input
              autoFocus
              placeholder={isCardio ? "Machine name" : "Exercise name"}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErr("");
              }}
            />
            <button className="small-btn" onClick={add}>
              Add
            </button>
          </div>
          <div className="err">{err}</div>
        </>
      ) : (
        <button
          className="link"
          onClick={() => {
            setAdding(true);
            setName(q.trim());
          }}
        >
          + Add {isCardio ? "cardio machine" : "exercise"}
        </button>
      )}
      {removed.length > 0 &&
        (showRemoved ? (
          <>
            <div className="label">Removed</div>
            {removed.map((e) => (
              <div key={e.id} className="editrow gone">
                <span className="name">{e.name}</span>
                <button className="ebtn" onClick={() => app.saveExercise({ ...e, hidden: false })}>
                  Restore
                </button>
              </div>
            ))}
          </>
        ) : (
          <button className="link muted-link" onClick={() => setShowRemoved(true)}>
            Show removed ({removed.length})
          </button>
        ))}
    </>
  );
}
