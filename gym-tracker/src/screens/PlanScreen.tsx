import { useState } from "react";
import { useApp } from "../App";
import { Header } from "../components/common";
import MonthReview from "../components/MonthReview";
import { buildPicks, dayLabel, daysAgoKey, daysLabel, monthKey, partsOnDay, shiftMonth, todayKey } from "../logic";
import { PARTS } from "../seed";
import type { Part } from "../types";
import { getTheme, setTheme, type Theme } from "../theme";

// Opening screen: choose today's body parts, see what you trained recently.
export default function PlanScreen() {
  const app = useApp();
  const { data, plan } = app;
  const [chosen, setChosen] = useState<Part[]>(plan.chosen);
  const [err, setErr] = useState("");
  const [theme, setThemeState] = useState<Theme>(getTheme);

  // The review appears once at the start of a month, for the month before.
  const thisMonth = monthKey(todayKey());
  const lastMonth = shiftMonth(thisMonth, -1);
  const hadLastMonth = data.entries.some((e) => monthKey(e.date) === lastMonth);
  const autoReview = app.meta("reviewSeen") !== thisMonth && hadLastMonth;
  const [reviewMonth, setReviewMonth] = useState<string | null>(autoReview ? lastMonth : null);

  const toggle = (p: Part) => {
    setErr("");
    setChosen(chosen.includes(p) ? chosen.filter((x) => x !== p) : [...chosen, p]);
  };

  async function next() {
    if (!chosen.length) {
      setErr("Pick at least one body part");
      return;
    }
    const mode = (app.meta("pickMode") as "auto" | "last") ?? "auto";
    const keep = plan.picks.filter((id) => {
      const ex = data.exercises.find((x) => x.id === id);
      return ex && chosen.includes(ex.part);
    });
    const picks = buildPicks(data, chosen, keep, mode);
    await app.setPlan({ chosen, picks: Array.from(new Set([...keep, ...picks])) });
    app.go({ name: "pick" });
  }

  return (
    <>
      {reviewMonth && (
        <MonthReview
          month={reviewMonth}
          onMonth={setReviewMonth}
          onClose={() => {
            setReviewMonth(null);
            if (app.meta("reviewSeen") !== thisMonth) app.setMeta("reviewSeen", thisMonth);
          }}
        />
      )}
      <Header title="What are you training today?" />
      <div className="tiles">
        {PARTS.map((p) => {
          const on = chosen.includes(p);
          const dl = daysLabel(data, p);
          return (
            <button key={p} className={"tile" + (p === "Cardio" ? " wide" : "") + (on ? " on" : "")} onClick={() => toggle(p)}>
              {on ? "✓ " : ""}
              {p}
              <small className={dl.old && !on ? "old" : ""}>{dl.text}</small>
            </button>
          );
        })}
      </div>
      <div className="err">{err}</div>
      <button className="start" onClick={next}>
        Next
      </button>
      <button className="skip" onClick={() => app.go({ name: "browse" })}>
        Skip, just log
      </button>

      <div className="label">Recently trained</div>
      <div className="recent">
        {Array.from({ length: 14 }, (_, i) => daysAgoKey(i)).map((k, i) => {
          const parts = partsOnDay(data, k);
          const note = app.meta("dayNote:" + k) as string | undefined;
          const content = (
            <>
              <span className="d">{dayLabel(k)}</span>
              <span>
                {parts.length ? parts.join(", ") : <span className="rest">{i === 0 ? "Nothing yet" : "Rest"}</span>}
                {note && <span className="dn">{note}</span>}
              </span>
            </>
          );
          return parts.length ? (
            <button key={k} className="rday tap" onClick={() => app.go({ name: "day", date: k })}>
              {content}
            </button>
          ) : (
            <div key={k} className="rday">
              {content}
            </div>
          );
        })}
      </div>
      <div className="footer-links">
        {!reviewMonth && (
          <button className="skip" onClick={() => setReviewMonth(thisMonth)}>
            Monthly review
          </button>
        )}
        <button className="skip" onClick={() => app.go({ name: "backup" })}>
          Backup and restore
        </button>
      </div>
      <div className="theme-row">
        <span className="muted">Theme</span>
        {(["auto", "light", "dark"] as Theme[]).map((t) => (
          <button
            key={t}
            className={theme === t ? "on" : ""}
            onClick={() => {
              setTheme(t);
              setThemeState(t);
            }}
          >
            {t === "auto" ? "Auto" : t === "light" ? "Light" : "Dark"}
          </button>
        ))}
      </div>
    </>
  );
}
