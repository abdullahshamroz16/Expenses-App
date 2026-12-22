"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Entry, Row, Template, buildReport, templates, toCsv } from "@/lib/cloud";

const TABS = ["Send", "Connections", "Schedule", "Share", "History"] as const;
const SERVICES = ["Google Sheets", "Dropbox", "OneDrive"];
const btn = "rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50";
const input = "rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm";
type Saved = { connected: string[]; schedule: string; history: Entry[] };
const EMPTY: Saved = { connected: [], schedule: "Off", history: [] };
const KEY = "cloud-export-v3";

export default function CloudHub({ expenses }: { expenses: Row[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Send");
  const [template, setTemplate] = useState<Template>("monthly");
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [email, setEmail] = useState("");
  const [job, setJob] = useState("");
  const [status, setStatus] = useState("");
  const [qr, setQr] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    try { setSaved({ ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }); } catch {}
    return () => clearTimeout(timer.current);
  }, []);

  function update(change: (s: Saved) => Saved) {
    setSaved((old) => {
      const next = change(old);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }
  const log = (action: string) =>
    update((s) => ({ ...s, history: [{ at: new Date().toISOString(), action, template: templates[template], count: expenses.length }, ...s.history].slice(0, 20) }));

  // Stands in for a server job: nothing leaves the browser.
  function simulate(label: string, done: () => void) {
    setJob(label);
    setStatus("");
    timer.current = setTimeout(() => { done(); setJob(""); setStatus(`Demo complete: ${label}. Nothing was sent.`); }, 1200);
  }

  function download() {
    const url = URL.createObjectURL(new Blob(["\uFEFF" + toCsv(buildReport(expenses, template))], { type: "text/csv;charset=utf-8" }));
    Object.assign(document.createElement("a"), { href: url, download: `${template}-report.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    log("Downloaded");
    setStatus("Download started.");
  }

  async function makeQr() {
    const total = expenses.reduce((n, e) => n + e.amount, 0).toFixed(2);
    const summary = buildReport(expenses, "category").slice(1).map((r) => `${r[0]}: ${r[2]}`).join("\n");
    try {
      setQr(await QRCode.toDataURL(`Expense summary\nTotal: ${total}\n${summary}`, { width: 220 }));
      log("Made QR code");
    } catch {
      setStatus("Could not create the QR code. Try again.");
    }
  }

  const table = buildReport(expenses, template);

  return (
    <>
      <button type="button" className={btn} onClick={() => { setStatus(""); setQr(""); ref.current?.showModal(); }}>Cloud export</button>
      <dialog ref={ref} aria-labelledby="hub-title" className="m-auto max-h-[90vh] w-[min(42rem,95vw)] overflow-y-auto rounded-2xl bg-slate-50 p-5 text-slate-900 shadow-2xl backdrop:bg-indigo-950/50">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="hub-title" className="text-lg font-semibold">Cloud export</h2>
            <p className="text-xs text-slate-500">{job ? `Working: ${job}…` : "Demo mode. Cloud services are simulated."}</p>
          </div>
          <button type="button" className="text-sm" onClick={() => ref.current?.close()}>Close</button>
        </div>
        <label className="mt-3 block text-sm">Template{" "}
          <select className={input} value={template} onChange={(e) => { setTemplate(e.target.value as Template); setQr(""); }}>
            {Object.entries(templates).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <nav className="my-3 flex flex-wrap gap-1 border-b">
          {TABS.map((t) => <button type="button" key={t} aria-current={tab === t} onClick={() => setTab(t)} className={`px-3 py-2 text-sm ${tab === t ? "border-b-2 border-indigo-600 font-semibold" : "text-slate-500"}`}>{t}</button>)}
        </nav>

        {tab === "Send" && (
          <div className="space-y-3">
            <div className="max-h-48 overflow-auto rounded-lg border bg-white">
              <table className="w-full text-left text-xs">
                <tbody>{table.slice(0, 11).map((r, i) => <tr key={i} className={i ? "border-t" : "font-semibold"}>{r.map((v, j) => <td key={j} className="px-2 py-1">{v}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">Preview of up to 10 rows.</p>
            <button type="button" className={btn} onClick={download}>Download CSV</button>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); simulate(`email to ${email}`, () => log(`Emailed (demo) to ${email}`)); }}>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="accountant@example.com" aria-label="Recipient email" className={`${input} flex-1`} />
              <button className={btn} disabled={!!job}>Send email</button>
            </form>
          </div>
        )}

        {tab === "Connections" && SERVICES.map((s) => {
          const on = saved.connected.includes(s);
          return (
            <div key={s} className="mb-2 flex items-center justify-between rounded-lg border bg-white p-3 text-sm">
              <span><b>{s}</b><span className={`block text-xs ${on ? "text-emerald-700" : "text-slate-500"}`}>{on ? "● Connected (demo)" : "○ Not connected"}</span></span>
              <span className="flex gap-2">
                {on && <button type="button" className={btn} disabled={!!job} onClick={() => simulate(`sync to ${s}`, () => log(`Synced (demo) to ${s}`))}>Sync now</button>}
                <button type="button" className="text-indigo-700" disabled={!!job} onClick={() => update((x) => ({ ...x, connected: on ? x.connected.filter((c) => c !== s) : [...x.connected, s] }))}>{on ? "Disconnect" : "Connect"}</button>
              </span>
            </div>
          );
        })}

        {tab === "Schedule" && (
          <div className="text-sm">
            <label>Back up{" "}
              <select className={input} value={saved.schedule} onChange={(e) => update((s) => ({ ...s, schedule: e.target.value }))}>
                {["Off", "Daily", "Weekly", "Monthly"].map((v) => <option key={v}>{v}</option>)}
              </select>
            </label>
            <p className="mt-2 text-slate-500">Your choice is saved, but no backups run. Real schedules need a server.</p>
          </div>
        )}

        {tab === "Share" && (
          <div className="space-y-2 text-sm">
            <p>Scan to read your total and category breakdown. Anyone who scans it can see these figures.</p>
            <button type="button" className={btn} onClick={makeQr}>Create QR code</button>
            {qr && <img src={qr} alt="QR code containing your expense summary" width={220} height={220} />}
          </div>
        )}

        {tab === "History" && (saved.history.length ? (
          <ul className="divide-y text-sm">
            {saved.history.map((h, i) => <li key={i} className="py-2"><b>{h.action}</b><span className="block text-xs text-slate-500">{new Date(h.at).toLocaleString()}, {h.template}, {h.count} expenses</span></li>)}
          </ul>
        ) : <p className="text-sm text-slate-500">No exports yet. Send or download a report to see it here.</p>)}

        <p role="status" className="mt-3 text-sm text-indigo-800">{status}</p>
      </dialog>
    </>
  );
}
