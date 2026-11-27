import { useApp } from "../App";
import { Header } from "../components/common";
import { daysLabel } from "../logic";
import { PARTS } from "../seed";

// All body parts, for logging without picking first.
export default function BrowseScreen() {
  const { data, go } = useApp();
  return (
    <>
      <Header title="All body parts" />
      <div className="tiles">
        {PARTS.map((p) => {
          const dl = daysLabel(data, p);
          return (
            <button key={p} className={"tile" + (p === "Cardio" ? " wide" : "")} onClick={() => go({ name: "list", part: p })}>
              {p}
              <small className={dl.old ? "old" : ""}>{dl.text}</small>
            </button>
          );
        })}
      </div>
    </>
  );
}
