import type { ReactElement } from "react";
import { useApp } from "../App";
import { cardioShort, isDone, lastShort, setsLine, todaysFor, warmSets, workSets } from "../logic";
import { WORK_SETS } from "../seed";
import type { Exercise } from "../types";

// One exercise row: name, emphasis hint, and last weight / today's progress.
export default function ExRow({ ex }: { ex: Exercise }) {
  const { data, go } = useApp();
  const t = todaysFor(data, ex.id);
  const done = isDone(data, ex);
  let right: ReactElement | null = null;
  if (done) {
    const last = t[t.length - 1];
    right = <small className="done">✓ {last.stages ? cardioShort(last, ex) : setsLine(workSets(last))}</small>;
  } else if (t.length && !ex.cardio) {
    const n = t.reduce((a, e) => a + workSets(e).length, 0);
    const wu = t.reduce((a, e) => a + warmSets(e).length, 0);
    right = <small className="prog">{n ? `${n} of ${WORK_SETS} working` : wu ? "Warm-up done" : ""}</small>;
  } else {
    const ls = lastShort(data, ex);
    if (ls) right = <small>{ls}</small>;
  }
  return (
    <button
      className={"row" + (done ? " donerow" : "")}
      onClick={() => go(ex.cardio ? { name: "cardio", exerciseId: ex.id } : { name: "log", exerciseId: ex.id })}
    >
      <span>
        <span className="name">{ex.name}</span>
        {ex.hint && <span className="hint">{ex.hint}</span>}
      </span>
      {right}
    </button>
  );
}
