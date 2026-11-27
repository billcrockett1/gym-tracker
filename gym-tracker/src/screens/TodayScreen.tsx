import { useState } from "react";
import { useApp } from "../App";
import { Header } from "../components/common";
import ExRow from "../components/ExRow";
import { exMap, isDone, todayKey, todaysFor } from "../logic";
import { PARTS } from "../seed";

// Today's session: what's left to do and what's done.
export default function TodayScreen() {
  const app = useApp();
  const { data, plan } = app;
  const ex = exMap(data);
  const today = todayKey();
  // Anything logged today counts as part of today's session.
  const ids = [...plan.picks];
  data.entries.forEach((e) => {
    if (e.date === today && todaysFor(data, e.exerciseId).length && !ids.includes(e.exerciseId)) ids.push(e.exerciseId);
  });
  const list = ids.map((id) => ex.get(id)).filter((x): x is NonNullable<typeof x> => !!x);
  const byPart = (a: (typeof list)[0], b: (typeof list)[0]) => PARTS.indexOf(a.part) - PARTS.indexOf(b.part);
  const todo = list.filter((e) => !isDone(data, e)).sort(byPart);
  const done = list.filter((e) => isDone(data, e)).sort(byPart);
  const parts = PARTS.filter((p) => list.some((e) => e.part === p));

  const noteKey = "dayNote:" + today;
  const dayNote = (app.meta(noteKey) as string | undefined) ?? "";
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState(dayNote);

  return (
    <>
      <Header
        title="Today"
        right={
          <button className="hbtn" onClick={() => app.reset({ name: "plan" })}>
            Change
          </button>
        }
      />
      {!list.length && <p className="muted">No exercises picked yet.</p>}
      {list.length > 0 && (
        <div className="sec">
          <span>{parts.join(", ")}</span>
          <span>
            {done.length} of {list.length} done
          </span>
        </div>
      )}
      {list.length > 0 && (
        <>
          <div className="label">To do next</div>
          {!todo.length && <p className="muted">All done. Nice work.</p>}
          {todo.map((e) => (
            <ExRow key={e.id} ex={e} />
          ))}
        </>
      )}
      {done.length > 0 && (
        <>
          <div className="label">Done today</div>
          {done.map((e) => (
            <ExRow key={e.id} ex={e} />
          ))}
        </>
      )}
      <button className="link" onClick={() => app.go({ name: "pick" })}>
        + Add or change exercises
      </button>

      {noteOpen ? (
        <>
          <div className="label">Note for today</div>
          <textarea
            autoFocus
            placeholder="Anything about today (optional)"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <div className="note-actions">
            <button
              className="small-btn"
              onClick={async () => {
                await app.setMeta(noteKey, noteText.trim() || null);
                setNoteOpen(false);
              }}
            >
              Save
            </button>
            <button className="small-btn ghost" onClick={() => setNoteOpen(false)}>
              Cancel
            </button>
          </div>
        </>
      ) : dayNote ? (
        <div className="daynote">
          <span className="muted">Today: </span>
          {dayNote}{" "}
          <button
            className="link inline"
            onClick={() => {
              setNoteText(dayNote);
              setNoteOpen(true);
            }}
          >
            Edit
          </button>
        </div>
      ) : (
        <button
          className="link"
          onClick={() => {
            setNoteText("");
            setNoteOpen(true);
          }}
        >
          + Note for today
        </button>
      )}
      <button className="skip" onClick={() => app.go({ name: "browse" })}>
        All body parts
      </button>
    </>
  );
}
