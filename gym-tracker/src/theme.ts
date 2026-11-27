// Light / dark / follow-the-phone. Kept in this browser's settings (not in your
// workout data) so the right colours are used the instant the app opens.

export type Theme = "auto" | "light" | "dark";
const KEY = "gym-theme";

export function getTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY);
    if (t === "light" || t === "dark" || t === "auto") return t;
  } catch {
    // Storage unavailable: fall back to following the phone.
  }
  return "auto";
}

export function applyTheme(t: Theme): void {
  document.documentElement.setAttribute("data-theme", t);
  const dark = t === "dark" || (t === "auto" && !window.matchMedia("(prefers-color-scheme: light)").matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121212" : "#f2f2f0");
}

export function setTheme(t: Theme): void {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    // Still applies for this visit.
  }
  applyTheme(t);
}
