import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import { applyTheme, getTheme } from "./theme";

applyTheme(getTheme());
// In Auto, follow the phone when it switches between light and dark.
window.matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", () => applyTheme(getTheme()));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Offline support: only on the live site, not while testing.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app still works online without it.
    });
  });
}
