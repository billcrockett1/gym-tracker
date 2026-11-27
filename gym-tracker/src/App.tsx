import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { askToKeepData, loadAll, put, remove } from "./db";
import { todayKey } from "./logic";
import type { AllData, Entry, Equipment, Exercise, Part } from "./types";
import PlanScreen from "./screens/PlanScreen";
import PickScreen from "./screens/PickScreen";
import TodayScreen from "./screens/TodayScreen";
import BrowseScreen from "./screens/BrowseScreen";
import ListScreen from "./screens/ListScreen";
import LogScreen from "./screens/LogScreen";
import CardioScreen from "./screens/CardioScreen";
import HistoryScreen from "./screens/HistoryScreen";
import DayScreen from "./screens/DayScreen";
import BackupScreen from "./screens/BackupScreen";

export type View =
  | { name: "plan" }
  | { name: "pick" }
  | { name: "today" }
  | { name: "browse" }
  | { name: "list"; part: Part }
  | { name: "log"; exerciseId: string; equipmentId?: string }
  | { name: "cardio"; exerciseId: string }
  | { name: "history"; exerciseId: string }
  | { name: "day"; date: string }
  | { name: "backup" };

export type DayPlan = { chosen: Part[]; picks: string[] };

export type Ctx = {
  data: AllData;
  meta: (key: string) => unknown;
  setMeta: (key: string, value: unknown) => Promise<void>;
  saveEntry: (e: Entry) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  saveEquipment: (e: Equipment) => Promise<void>;
  saveExercise: (e: Exercise) => Promise<void>;
  reload: () => Promise<void>;
  plan: DayPlan;
  setPlan: (p: DayPlan) => Promise<void>;
  go: (v: View) => void; // open a screen (Back returns here)
  back: () => void;
  reset: (v: View, under?: View[]) => void; // jump, replacing the Back trail
  canGoBack: boolean;
};

const AppCtx = createContext<Ctx | null>(null);
export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error("App context missing");
  return c;
}

export default function App() {
  const [data, setData] = useState<AllData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [stack, setStack] = useState<View[]>([]);
  const [view, setView] = useState<View>({ name: "plan" });
  const askedToKeep = useRef(false);

  useEffect(() => {
    loadAll()
      .then((d) => {
        setData(d);
        // Mid-session? Open straight to Today.
        const p = d.meta.find((m) => m.key === "plan:" + todayKey())?.value as DayPlan | undefined;
        const loggedToday = d.entries.some((e) => e.date === todayKey());
        if ((p && p.picks.length) || loggedToday) {
          setStack([{ name: "plan" }]);
          setView({ name: "today" });
        }
      })
      .catch((e) => setLoadError(String(e?.message || e)));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const ctx = useMemo<Ctx | null>(() => {
    if (!data) return null;
    const metaMap = new Map(data.meta.map((m) => [m.key, m.value]));
    // Update in place (keeps list order), or add to the end if new.
    const replace = <T extends { id: string }>(list: T[], item: T) =>
      list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
    const keep = () => {
      if (!askedToKeep.current) {
        askedToKeep.current = true;
        askToKeepData();
      }
    };
    const setMeta = async (key: string, value: unknown) => {
      if (value === null || value === undefined) {
        await remove("meta", key);
        setData((d) => d && { ...d, meta: d.meta.filter((m) => m.key !== key) });
      } else {
        const m = { key, value };
        await put("meta", m);
        setData((d) => d && { ...d, meta: [...d.meta.filter((x) => x.key !== key), m] });
      }
    };
    const planKey = "plan:" + todayKey();
    const plan = (metaMap.get(planKey) as DayPlan | undefined) ?? { chosen: [], picks: [] };
    return {
      data,
      meta: (k) => metaMap.get(k),
      setMeta,
      async saveEntry(e) {
        await put("entries", e);
        keep();
        setData((d) => d && { ...d, entries: replace(d.entries, e) });
      },
      async deleteEntry(id) {
        await remove("entries", id);
        setData((d) => d && { ...d, entries: d.entries.filter((x) => x.id !== id) });
      },
      async saveEquipment(eq) {
        await put("equipment", eq);
        setData((d) => d && { ...d, equipment: replace(d.equipment, eq) });
      },
      async saveExercise(ex) {
        await put("exercises", ex);
        setData((d) => d && { ...d, exercises: replace(d.exercises, ex) });
      },
      async reload() {
        setData(await loadAll());
      },
      plan,
      setPlan: (p) => setMeta(planKey, p),
      go(v) {
        setStack([...stack, view]);
        setView(v);
      },
      back() {
        const prev = stack[stack.length - 1];
        setStack(stack.slice(0, -1));
        setView(prev ?? { name: "plan" });
      },
      reset(v, under = []) {
        setStack(under);
        setView(v);
      },
      canGoBack: view.name !== "plan",
    };
  }, [data, view, stack]);

  if (loadError) {
    return (
      <div className="app">
        <h1>Couldn't open your saved data</h1>
        <p className="muted">{loadError}</p>
        <p className="muted">Close the app fully and open it again.</p>
      </div>
    );
  }
  if (!ctx) return <div className="app" />;

  let screen: ReactNode;
  switch (view.name) {
    case "plan":
      screen = <PlanScreen />;
      break;
    case "pick":
      screen = <PickScreen />;
      break;
    case "today":
      screen = <TodayScreen />;
      break;
    case "browse":
      screen = <BrowseScreen />;
      break;
    case "list":
      screen = <ListScreen key={view.part} part={view.part} />;
      break;
    case "log":
      screen = <LogScreen key={view.exerciseId} exerciseId={view.exerciseId} startEquipmentId={view.equipmentId} />;
      break;
    case "cardio":
      screen = <CardioScreen key={view.exerciseId} exerciseId={view.exerciseId} />;
      break;
    case "history":
      screen = <HistoryScreen exerciseId={view.exerciseId} />;
      break;
    case "day":
      screen = <DayScreen date={view.date} />;
      break;
    case "backup":
      screen = <BackupScreen />;
      break;
  }

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">{screen}</div>
    </AppCtx.Provider>
  );
}
