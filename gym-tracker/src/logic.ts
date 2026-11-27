// Calculations used across the app. No screens here, just the rules.

import { PAIN_TAG, PARTS, SLOTS, TOP_REPS, WORK_SETS } from "./seed";
import type { AllData, Entry, Exercise, Note, Part, SetRec, Stage } from "./types";

/* ---------- Dates ---------- */

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function todayKey(): string {
  return ymd(new Date());
}
export function dObj(k: string): Date {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}
export function daysAgoKey(n: number): string {
  const d = new Date();
  d.setHours(12);
  d.setDate(d.getDate() - n);
  return ymd(d);
}
export function daysBetween(a: string, b: string): number {
  return Math.round((dObj(b).getTime() - dObj(a).getTime()) / 86400000);
}
export function niceDate(k: string): string {
  const d = dObj(k);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return `${d.getDate()} ${MON[d.getMonth()]}${sameYear ? "" : " " + d.getFullYear()}`;
}
export function dayLabel(k: string): string {
  const n = daysBetween(k, todayKey());
  if (n === 0) return "Today";
  if (n === 1) return "Yesterday";
  const d = dObj(k);
  return `${WD[d.getDay()]} ${d.getDate()}`;
}
export function longDay(k: string): string {
  const d = dObj(k);
  return `${WD[d.getDay()]} ${niceDate(k)}`;
}
export function monthKey(k: string): string {
  return k.slice(0, 7);
}
export function shiftMonth(mk: string, n: number): string {
  let y = +mk.slice(0, 4);
  let m = +mk.slice(5, 7) - 1 + n;
  y += Math.floor(m / 12);
  m = ((m % 12) + 12) % 12;
  return `${y}-${String(m + 1).padStart(2, "0")}`;
}
export function monthName(mk: string): string {
  return MONTHS[+mk.slice(5, 7) - 1];
}

/* ---------- Numbers ---------- */

// 37.5 stays 37.5, 38.125 stays 38.125, 12.0 becomes 12.
export function kg(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}
// Accepts 37.5, 37,5, .625 or 0.625. null = empty, NaN = not a number.
export function parseNum(v: string): number | null {
  const t = String(v).trim().replace(",", ".");
  if (t === "") return null;
  if (!/^\d*\.?\d{0,3}$/.test(t) || t === ".") return NaN;
  return parseFloat(t);
}
export function total(s: SetRec): number {
  return s.addOns.reduce((t, a) => t + a, s.base);
}
// "37.5 + 0.625" or just "37.5"
export function weightLabel(s: SetRec): string {
  return s.addOns.length ? `${kg(s.base)} + ${s.addOns.map(kg).join(" + ")}` : kg(s.base);
}

/* ---------- Sets ---------- */

export const workSets = (e: Entry | null | undefined) => (e?.sets ?? []).filter((s) => s.kind !== "warm");
export const warmSets = (e: Entry | null | undefined) => (e?.sets ?? []).filter((s) => s.kind === "warm");
export const hasData = (e: Entry) => (e.sets?.length ?? 0) > 0 || (e.stages?.length ?? 0) > 0;
export const hasPain = (n: Note | null | undefined) => !!n && n.tags.includes(PAIN_TAG);

// "12 kg × 10, 9" when the weight is the same, otherwise each set listed.
export function setsLine(sets: SetRec[]): string {
  if (!sets.length) return "";
  const ls = sets.map(weightLabel);
  if (ls.every((x) => x === ls[0])) {
    const anyReps = sets.some((s) => s.reps != null);
    return `${ls[0]} kg${anyReps ? " × " + sets.map((s) => (s.reps == null ? "–" : s.reps)).join(", ") : ""}`;
  }
  return sets.map((s) => (s.reps == null ? `${weightLabel(s)} kg` : `${weightLabel(s)} × ${s.reps}`)).join(", ");
}

// Suggest going heavier only when every working set reached the top of the
// 8–12 range, and never when there was a pain note.
export function readyToGoUp(e: Entry | null): boolean {
  if (!e || !e.sets || hasPain(e.note)) return false;
  const wk = workSets(e);
  return wk.length >= WORK_SETS && wk.every((s) => s.reps != null && s.reps >= TOP_REPS);
}

/* ---------- Cardio ---------- */

function uniqSeq(arr: (string | undefined)[]): string[] {
  const o: string[] = [];
  arr.forEach((v) => {
    if (v && o[o.length - 1] !== v) o.push(v);
  });
  return o;
}
export function minutes(stages: Stage[]): number {
  return stages.reduce((t, s) => t + (parseFloat(String(s.min).replace(",", ".")) || 0), 0);
}
export function distUnit(ex: Exercise): string {
  return ex.id === "x-rowing-machine" || ex.id === "x-stair-climber" ? "m" : "km";
}
export function cardioShort(e: Entry, ex: Exercise): string {
  const st = e.stages ?? [];
  const m = kg(minutes(st)) + " min";
  if (ex.cardio === "tread") {
    const sp = uniqSeq(st.map((s) => s.speed));
    return m + (sp.length ? ` · ${sp.join(" → ")} km/h` : "");
  }
  const lv = uniqSeq(st.map((s) => s.level));
  return m + (lv.length ? ` · level ${lv.join(" → ")}` : "");
}
export function cardioLong(e: Entry, ex: Exercise): string {
  let s = cardioShort(e, ex);
  if (ex.cardio === "tread") {
    const inc = uniqSeq((e.stages ?? []).map((x) => x.incline));
    if (inc.length) s += ` · incline ${inc.join(" → ")}%`;
  }
  if (e.dist) s += ` · ${e.dist} ${distUnit(ex)}`;
  return s;
}

/* ---------- Looking things up ---------- */

export function byDateThenTime(a: Entry, b: Entry): number {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : a.updatedAt - b.updatedAt;
}
export function entriesFor(data: AllData, exId: string, eqId: string): Entry[] {
  return data.entries.filter((e) => e.exerciseId === exId && e.equipmentId === eqId).sort(byDateThenTime);
}
export function todayEntry(data: AllData, exId: string, eqId: string): Entry | null {
  const t = todayKey();
  return data.entries.find((e) => e.exerciseId === exId && e.equipmentId === eqId && e.date === t) ?? null;
}
export function lastEntry(data: AllData, exId: string, eqId: string): Entry | null {
  const t = todayKey();
  const es = entriesFor(data, exId, eqId).filter((e) => e.date < t && hasData(e));
  return es.length ? es[es.length - 1] : null;
}
export function latestForEx(data: AllData, exId: string, beforeToday = false): Entry | null {
  const t = todayKey();
  let best: Entry | null = null;
  for (const e of data.entries) {
    if (e.exerciseId !== exId || !hasData(e)) continue;
    if (beforeToday && e.date >= t) continue;
    if (!best || byDateThenTime(e, best) > 0) best = e;
  }
  return best;
}
export function todaysFor(data: AllData, exId: string): Entry[] {
  const t = todayKey();
  return data.entries.filter((e) => e.exerciseId === exId && e.date === t && hasData(e));
}
export function exMap(data: AllData): Map<string, Exercise> {
  return new Map(data.exercises.map((x) => [x.id, x]));
}
export function partOf(data: AllData, e: Entry): Part | null {
  return data.exercises.find((x) => x.id === e.exerciseId)?.part ?? null;
}
export function isDone(data: AllData, ex: Exercise): boolean {
  const t = todaysFor(data, ex.id);
  if (!t.length) return false;
  if (ex.cardio) return true;
  return t.reduce((n, e) => n + workSets(e).length, 0) >= WORK_SETS;
}
export function lastShort(data: AllData, ex: Exercise): string {
  const l = latestForEx(data, ex.id);
  if (!l) return "";
  if (l.stages) return cardioShort(l, ex);
  const wk = workSets(l);
  const s = wk.length ? wk[0] : l.sets![l.sets!.length - 1];
  return `${weightLabel(s)} kg`;
}
export function painEntry(data: AllData, exId: string): Entry | null {
  const l = latestForEx(data, exId, true);
  return l && hasPain(l.note) ? l : null;
}
export function lastDateForPart(data: AllData, p: Part): string | null {
  const ex = exMap(data);
  let best: string | null = null;
  for (const e of data.entries) {
    if (!hasData(e) || ex.get(e.exerciseId)?.part !== p) continue;
    if (!best || e.date > best) best = e.date;
  }
  return best;
}
export function daysLabel(data: AllData, p: Part): { text: string; old: boolean } {
  const d = lastDateForPart(data, p);
  if (!d) return { text: "Not yet", old: true };
  const n = daysBetween(d, todayKey());
  return { text: n === 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`, old: n >= 10 };
}
export function partsOnDay(data: AllData, k: string): Part[] {
  const ex = exMap(data);
  const set = new Set<Part>();
  data.entries.forEach((e) => {
    if (e.date === k && hasData(e)) {
      const p = ex.get(e.exerciseId)?.part;
      if (p) set.add(p);
    }
  });
  return PARTS.filter((p) => set.has(p));
}
export function sortRecentFirst(data: AllData, list: Exercise[]): Exercise[] {
  const latest = new Map(list.map((e) => [e.id, latestForEx(data, e.id)]));
  return [...list].sort((a, b) => {
    const la = latest.get(a.id);
    const lb = latest.get(b.id);
    if (la && lb) return la.date < lb.date ? 1 : la.date > lb.date ? -1 : 0;
    if (la) return -1;
    if (lb) return 1;
    return 0;
  });
}

/* ---------- Suggested exercises ---------- */

// Order for a body part: exercises not done for longest first, plus one you've
// never tried (except cardio). Exercises with a pain note last time are left out.
export function candidates(data: AllData, p: Part): { order: string[]; pained: string[] } {
  const list = data.exercises.filter((e) => e.part === p && !e.hidden);
  const fam: { id: string; date: string }[] = [];
  const fresh: string[] = [];
  const pained: string[] = [];
  list.forEach((e) => {
    if (painEntry(data, e.id)) pained.push(e.id);
    else {
      const l = latestForEx(data, e.id);
      if (l) fam.push({ id: e.id, date: l.date });
      else fresh.push(e.id);
    }
  });
  fam.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const famIds = fam.map((f) => f.id);
  const n = SLOTS[p] ?? 2;
  const head = famIds.slice(0, n >= 2 ? n - 1 : n);
  const order = [...head, ...fresh.slice(0, 1), ...famIds.slice(head.length), ...fresh.slice(1)];
  return { order, pained };
}

export function buildPicks(data: AllData, chosen: Part[], current: string[], mode: "auto" | "last"): string[] {
  const ex = exMap(data);
  const out = current.filter((id) => todaysFor(data, id).length > 0);
  const t = todayKey();
  for (const p of PARTS.filter((x) => chosen.includes(x))) {
    let have = out.filter((id) => ex.get(id)?.part === p).length;
    if (mode === "auto") {
      const n = SLOTS[p] ?? 2;
      for (const id of candidates(data, p).order) {
        if (have >= n) break;
        if (!out.includes(id)) {
          out.push(id);
          have++;
        }
      }
    } else {
      let d: string | null = null;
      data.entries.forEach((e) => {
        if (hasData(e) && e.date < t && ex.get(e.exerciseId)?.part === p && (!d || e.date > d)) d = e.date;
      });
      if (d)
        data.entries
          .filter((e) => e.date === d && hasData(e) && ex.get(e.exerciseId)?.part === p)
          .sort(byDateThenTime)
          .forEach((e) => {
            const x = ex.get(e.exerciseId);
            if (x && !x.hidden && !out.includes(e.exerciseId) && !painEntry(data, e.exerciseId)) out.push(e.exerciseId);
          });
    }
  }
  return out;
}

/* ---------- Monthly review ---------- */

export type MonthStats = {
  days: number;
  prevDays: number;
  cardioMin: number;
  topMachine: string | null;
  best: { exId: string; eqId: string; from: number; to: number } | null;
  upCount: number;
  top: { part: Part; n: number }[];
  notTrained: Part[];
  pains: Entry[];
};

function maxWork(e: Entry): number | null {
  const w = workSets(e);
  return w.length ? Math.max(...w.map(total)) : null;
}

export function monthStats(data: AllData, mk: string): MonthStats {
  const ex = exMap(data);
  const es = data.entries.filter((e) => monthKey(e.date) === mk && hasData(e));
  const prev = shiftMonth(mk, -1);
  const days = new Set(es.map((e) => e.date));
  const prevDays = new Set(data.entries.filter((e) => monthKey(e.date) === prev && hasData(e)).map((e) => e.date));
  let cardioMin = 0;
  const byMachine = new Map<string, number>();
  es.forEach((e) => {
    if (e.stages) {
      const m = minutes(e.stages);
      cardioMin += m;
      byMachine.set(e.exerciseId, (byMachine.get(e.exerciseId) ?? 0) + m);
    }
  });
  let topMachine: string | null = null;
  byMachine.forEach((v, k) => {
    if (!topMachine || v > (byMachine.get(topMachine) ?? 0)) topMachine = k;
  });
  // Improvement compares the same exercise on the same equipment only.
  const pairs = new Map<string, { date: string; w: number }[]>();
  es.forEach((e) => {
    if (!e.sets) return;
    const w = maxWork(e);
    if (w == null) return;
    const k = e.exerciseId + "|" + e.equipmentId;
    pairs.set(k, [...(pairs.get(k) ?? []), { date: e.date, w }]);
  });
  let best: MonthStats["best"] = null;
  let upCount = 0;
  pairs.forEach((arr, k) => {
    if (arr.length < 2) return;
    arr.sort((a, b) => (a.date < b.date ? -1 : 1));
    const diff = arr[arr.length - 1].w - arr[0].w;
    if (diff > 0) {
      upCount++;
      if (!best || diff > best.to - best.from) {
        const [exId, eqId] = k.split("|");
        best = { exId, eqId, from: arr[0].w, to: arr[arr.length - 1].w };
      }
    }
  });
  const partDays = new Map<Part, Set<string>>(PARTS.map((p) => [p, new Set<string>()]));
  es.forEach((e) => {
    const p = ex.get(e.exerciseId)?.part;
    if (p) partDays.get(p)!.add(e.date);
  });
  const counts = PARTS.map((p) => ({ part: p, n: partDays.get(p)!.size }));
  return {
    days: days.size,
    prevDays: prevDays.size,
    cardioMin,
    topMachine,
    best,
    upCount,
    top: counts.filter((c) => c.n > 0).sort((a, b) => b.n - a.n).slice(0, 2),
    notTrained: counts.filter((c) => c.n === 0).map((c) => c.part),
    pains: es.filter((e) => hasPain(e.note)),
  };
}
