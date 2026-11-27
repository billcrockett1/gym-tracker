import { useRef, useState } from "react";
import { useApp } from "../App";
import { Header } from "../components/common";
import { makeBackup, readBackup, restoreBackup, type Backup } from "../db";
import { niceDate, todayKey } from "../logic";

// Save your data to a file, or load it back from one.
export default function BackupScreen() {
  const app = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [pending, setPending] = useState<Backup | null>(null);
  const [busy, setBusy] = useState(false);
  const lastBackup = app.meta("lastBackup") as string | undefined;

  async function save() {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const b = await makeBackup();
      const name = `gym-backup-${todayKey()}.json`;
      const file = new File([JSON.stringify(b)], name, { type: "application/json" });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      let shared = false;
      // On iPhone this opens the Share sheet: choose "Save to Files".
      if (nav.canShare && nav.canShare({ files: [file] }) && nav.share) {
        try {
          await nav.share({ files: [file], title: "Gym backup" });
          shared = true;
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") {
            setMsg("Backup cancelled.");
            return;
          }
        }
      }
      if (!shared) {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
      await app.setMeta("lastBackup", todayKey());
      setMsg("Backup saved. Keep the file somewhere safe, like iCloud Drive.");
    } catch {
      setErr("Couldn't make the backup. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function chooseFile(f: File | undefined) {
    setErr("");
    setMsg("");
    setPending(null);
    if (!f) return;
    try {
      setPending(readBackup(await f.text()));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "That file couldn't be read.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function restore() {
    if (!pending) return;
    setBusy(true);
    try {
      await restoreBackup(pending);
      await app.reload();
      setPending(null);
      setMsg("Backup restored.");
    } catch {
      setErr("Couldn't restore. Your data hasn't been changed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Header title="Backup and restore" />
      <div className="card">
        <p className="info">
          Your workouts are stored only on this phone. If you clear Safari's website data, delete the app from your Home
          Screen, or lose your phone, they're gone. A backup file is your safety net.
        </p>
        <p className="muted small">{lastBackup ? `Last backup: ${niceDate(lastBackup)}` : "You haven't made a backup yet."}</p>
      </div>
      <button className="start" onClick={save} disabled={busy}>
        Back up my data
      </button>
      <p className="muted small center">On iPhone, choose "Save to Files" in the menu that opens.</p>

      <div className="label">Restore from a backup</div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        style={{ display: "none" }}
        onChange={(e) => chooseFile(e.target.files?.[0])}
      />
      {!pending ? (
        <button className="rvbtn" onClick={() => fileRef.current?.click()} disabled={busy}>
          Choose backup file
        </button>
      ) : (
        <div className="card warnbox">
          <p>
            This backup is from <b>{niceDate(pending.exportedAt.slice(0, 10))}</b> and holds{" "}
            <b>{pending.data.entries.length}</b> logged entries.
          </p>
          <p>Restoring replaces everything currently on this phone with the backup.</p>
          <div className="note-actions">
            <button className="small-btn danger" onClick={restore} disabled={busy}>
              Replace my data
            </button>
            <button className="small-btn ghost" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {err && <div className="err">{err}</div>}
      {msg && <div className="toast">{msg}</div>}
    </>
  );
}
