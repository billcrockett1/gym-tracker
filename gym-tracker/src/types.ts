// The shapes of everything the app stores.

export type Part =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Biceps"
  | "Triceps"
  | "Forearms"
  | "Legs"
  | "Core / Abs"
  | "Cardio";

export type SetKind = "warm" | "work";

export type SetRec = {
  kind: SetKind;
  base: number; // main weight, e.g. 37.5
  addOns: number[]; // add-on weights, e.g. [0.625]
  reps: number | null; // null = weight only
  at: number; // time saved
};

// One stage of a cardio session. Values are kept exactly as typed.
export type Stage = { min: string; speed?: string; incline?: string; level?: string };

export type Note = { tags: string[]; text: string };

// One entry = one exercise, on one piece of equipment, on one day.
export type Entry = {
  id: string;
  date: string; // YYYY-MM-DD
  exerciseId: string;
  equipmentId: string;
  sets?: SetRec[]; // strength
  stages?: Stage[]; // cardio
  dist?: string; // cardio, optional
  note: Note | null;
  updatedAt: number;
};

export type Equipment = {
  id: string;
  name: string;
  addOns: number[];
  createdAt: number;
};

export type CardioType = "tread" | "level";

export type Exercise = {
  id: string;
  name: string;
  part: Part;
  equipmentIds: string[];
  custom: boolean;
  hidden?: boolean;
  cardio?: CardioType;
  main: string; // muscles mainly worked ("" = not set)
  also: string; // muscles also worked
  hint: string; // short emphasis label for lists
  why: string; // one-line explanation
};

export type Meta = { key: string; value: unknown };

export type AllData = {
  equipment: Equipment[];
  exercises: Exercise[];
  entries: Entry[];
  meta: Meta[];
};
