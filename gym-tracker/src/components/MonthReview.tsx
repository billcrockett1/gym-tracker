import { useApp } from "../App";
import { kg, monthKey, monthName, monthStats, niceDate, shiftMonth, todayKey } from "../logic";

// "November in review" card: shown once a month, reopened from the link.
export default function MonthReview(props: { month: string; onMonth: (m: string) => void; onClose: () => void }) {
  const { data, go } = useApp();
  const mk = props.month;
  const cur = monthKey(todayKey());
  const s = monthStats(data, mk);
  const ex = (id: string) => data.exercises.find((x) => x.id === id);
  const prevName = monthName(shiftMonth(mk, -1));
  const diff = s.days - s.prevDays;
  const cmp = s.prevDays
    ? diff > 0
      ? `${diff} more than ${prevName}`
      : diff < 0
      ? `${-diff} fewer than ${prevName}`
      : `Same as ${prevName}`
    : "";

  return (
    <div className="review">
      <div className="rv-head">
        <button className="ebtn" onClick={() => props.onMonth(shiftMonth(mk, -1))} aria-label="Previous month">
          ‹
        </button>
        <span>
          {monthName(mk)} {mk === cur ? "so far" : "in review"}
        </span>
        <button
          className="ebtn"
          style={{ visibility: mk >= cur ? "hidden" : "visible" }}
          onClick={() => props.onMonth(shiftMonth(mk, 1))}
          aria-label="Next month"
        >
          ›
        </button>
      </div>
      {!s.days ? (
        <p className="muted">Nothing logged in {monthName(mk)}.</p>
      ) : (
        <>
          <div className="rv-grid">
            <div className="rv-box">
              <div className="rv-l">Days trained</div>
              <div className="rv-n">{s.days}</div>
              {cmp && <div className={"rv-s" + (diff > 0 ? " good" : "")}>{cmp}</div>}
            </div>
            <div className="rv-box">
              <div className="rv-l">Cardio</div>
              <div className="rv-n">{kg(s.cardioMin)} min</div>
              {s.topMachine && <div className="rv-s">mostly {ex(s.topMachine)?.name.toLowerCase()}</div>}
            </div>
          </div>
          {s.best && (
            <div className="rv-box">
              <div className="rv-l">Biggest improvement</div>
              <div className="rv-v">
                {ex(s.best.exId)?.name}: {kg(s.best.from)} → {kg(s.best.to)} kg
              </div>
              <div className="rv-s">
                Working weight, {data.equipment.find((q) => q.id === s.best!.eqId)?.name}, start vs end of month
              </div>
            </div>
          )}
          {s.upCount > 0 && (
            <div className="rv-box">
              <div className="rv-l">Weight went up on</div>
              <div className="rv-v">
                {s.upCount} exercise{s.upCount === 1 ? "" : "s"}
              </div>
            </div>
          )}
          <div className="rv-box">
            <div className="rv-l">Most trained</div>
            <div>{s.top.map((c) => `${c.part} (${c.n}×)`).join(" · ")}</div>
            {s.notTrained.length > 0 && <div className="rv-s warn">Not trained: {s.notTrained.join(", ")}</div>}
          </div>
          {s.pains.length > 0 && (
            <div className="rv-pain">
              {s.pains.length} pain note{s.pains.length === 1 ? "" : "s"}:{" "}
              {s.pains.map((e) => `${ex(e.exerciseId)?.name} (${niceDate(e.date)})`).join(", ")}
            </div>
          )}
        </>
      )}
      <button className="rvbtn" onClick={() => go({ name: "backup" })}>
        Back up my data
      </button>
      <button className="skip" onClick={props.onClose}>
        Close
      </button>
    </div>
  );
}
