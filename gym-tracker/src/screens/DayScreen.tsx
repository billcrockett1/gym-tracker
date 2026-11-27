import { useApp } from "../App";
import { Header, NoteBox } from "../components/common";
import { byDateThenTime, cardioLong, hasData, longDay, setsLine, warmSets, workSets } from "../logic";
import { PARTS } from "../seed";

// One past day: everything you did, grouped by body part.
export default function DayScreen({ date }: { date: string }) {
  const app = useApp();
  const { data } = app;
  const entries = data.entries.filter((e) => e.date === date && hasData(e)).sort(byDateThenTime);
  const exOf = (id: string) => data.exercises.find((x) => x.id === id);
  const note = app.meta("dayNote:" + date) as string | undefined;
  const parts = PARTS.filter((p) => entries.some((e) => exOf(e.exerciseId)?.part === p));

  return (
    <>
      <Header title={longDay(date)} />
      {note && <div className="daynote">{note}</div>}
      {parts.map((p) => (
        <div key={p}>
          <div className="label">{p}</div>
          {entries
            .filter((e) => exOf(e.exerciseId)?.part === p)
            .map((e) => {
              const ex = exOf(e.exerciseId)!;
              return (
                <button key={e.id} className="card daycard" onClick={() => app.go({ name: "history", exerciseId: ex.id })}>
                  <div className="name">{ex.name}</div>
                  {e.sets ? (
                    <div className="muted">
                      {warmSets(e).length > 0 && <>Warm-up {setsLine(warmSets(e))} · </>}
                      Working {setsLine(workSets(e)) || "–"}
                    </div>
                  ) : (
                    <div className="muted">{cardioLong(e, ex)}</div>
                  )}
                  <NoteBox note={e.note} label="Note" />
                </button>
              );
            })}
        </div>
      ))}
    </>
  );
}
