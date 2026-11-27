// Everything the app remembers is stored on the phone in IndexedDB.
// Nothing is sent anywhere. Each change is written immediately.

import { SEED_EQUIPMENT, SEED_EXERCISES } from "./seed";
import type { AllData, Entry, Equipment, Exercise, Meta } from "./types";

type StoreName = "equipment" | "exercises" | "entries" | "meta";
const STORES: StoreName[] = ["equipment", "exercises", "entries", "meta"];

const DB_NAME = "gym-notebook";
// Version 1 is the first released layout. Future versions ADD upgrade steps
// below (ev.oldVersion < 2, < 3 …) and must never delete your data.
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = req.result;
      const tx = req.transaction!;
      if (ev.oldVersion < 1) {
        db.createObjectStore("equipment", { keyPath: "id" });
        db.createObjectStore("exercises", { keyPath: "id" });
        const entries = db.createObjectStore("entries", { keyPath: "id" });
        entries.createIndex("date", "date");
        entries.createIndex("exerciseId", "exerciseId");
        db.createObjectStore("meta", { keyPath: "key" });
        const now = Date.now();
        SEED_EQUIPMENT.forEach((e, i) => tx.objectStore("equipment").put({ ...e, createdAt: now + i }));
        SEED_EXERCISES.forEach((e) => tx.objectStore("exercises").put(e));
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
    req.onblocked = () => {
      dbPromise = null;
      reject(new Error("Close other open copies of the app and try again."));
    };
  });
  return dbPromise;
}

function getAll<T>(db: IDBDatabase, store: StoreName): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const req = db.transaction(store, "readonly").objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAll(): Promise<AllData> {
  const db = await openDb();
  const [equipment, exercises, entries, meta] = await Promise.all([
    getAll<Equipment>(db, "equipment"),
    getAll<Exercise>(db, "exercises"),
    getAll<Entry>(db, "entries"),
    getAll<Meta>(db, "meta"),
  ]);
  // Keep the starting list's order (your own exercises go after, A–Z).
  const order = new Map(SEED_EXERCISES.map((e, i) => [e.id, i]));
  exercises.sort((a, b) => {
    const ia = order.get(a.id) ?? 1e6;
    const ib = order.get(b.id) ?? 1e6;
    return ia !== ib ? ia - ib : a.name.localeCompare(b.name);
  });
  return { equipment, exercises, entries, meta };
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Save was cancelled"));
  });
}

// Resolves only once the data is safely written.
export async function put(store: StoreName, value: unknown): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).put(value);
  return done(tx);
}

export async function remove(store: StoreName, id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).delete(id);
  return done(tx);
}

/* ---------- Backup and restore ---------- */

export const BACKUP_FORMAT = "gym-notebook-backup";

export type Backup = {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data: AllData;
};

export async function makeBackup(): Promise<Backup> {
  const data = await loadAll();
  return { format: BACKUP_FORMAT, version: DB_VERSION, exportedAt: new Date().toISOString(), data };
}

// Checks a file really is one of our backups before anything is replaced.
export function readBackup(text: string): Backup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a backup from this app.");
  }
  const b = parsed as Partial<Backup>;
  const d = b && (b.data as Partial<AllData> | undefined);
  if (
    !b ||
    b.format !== BACKUP_FORMAT ||
    !d ||
    !Array.isArray(d.equipment) ||
    !Array.isArray(d.exercises) ||
    !Array.isArray(d.entries) ||
    !Array.isArray(d.meta)
  ) {
    throw new Error("That file isn't a backup from this app.");
  }
  if (typeof b.version === "number" && b.version > DB_VERSION) {
    throw new Error("That backup is from a newer version of the app. Update the app first.");
  }
  return b as Backup;
}

// Replaces everything with the backup, all in one go: if anything fails,
// nothing is changed.
export async function restoreBackup(b: Backup): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORES, "readwrite");
  for (const s of STORES) tx.objectStore(s).clear();
  b.data.equipment.forEach((x) => tx.objectStore("equipment").put(x));
  b.data.exercises.forEach((x) => tx.objectStore("exercises").put(x));
  b.data.entries.forEach((x) => tx.objectStore("entries").put(x));
  b.data.meta.forEach((x) => tx.objectStore("meta").put(x));
  return done(tx);
}

// Asks the phone to keep this app's data even when storage is low.
export async function askToKeepData(): Promise<void> {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  } catch {
    // Not supported everywhere; the app still saves normally.
  }
}

export function newId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  } catch {
    // fall through
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}
