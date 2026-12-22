"use client";
import { useMemo, useRef, useState } from "react";
import { ExportExpense, Format, formats, safeName, saveBlob, selectExpenses, totalOf } from "@/lib/export/core";

const PREVIEW_LIMIT = 50;
const field = "w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-slate-900";

export default function ExportDialog({ expenses }: { expenses: ExportExpense[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const categories = useMemo(() => Array.from(new Set(expenses.map((e) => e.category))).sort(), [expenses]);
  const [format, setFormat] = useState<Format>("csv");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [excluded, setExcluded] = useState<string[]>([]);
  const [name, setName] = useState("expenses");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const rows = useMemo(
    () => selectExpenses(expenses, { start, end, categories: categories.filter((c) => !excluded.includes(c)) }),
    [expenses, categories, excluded, start, end]
  );
  const badRange = Boolean(start && end && start > end);

  async function runExport() {
    setBusy(true);
    setMessage("");
    try {
      const file = `${safeName(name)}.${format}`;
      saveBlob(await formats[format].build(rows), file);
      setMessage(`Download started: ${file}`);
    } catch (err) {
      console.error(err);
      setMessage("Export failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => { setMessage(""); ref.current?.showModal(); }}
        className="rounded-md border border-emerald-700 px-4 py-2 font-medium text-emerald-800 hover:bg-emerald-50">
        Export expenses
      </button>
      <dialog ref={ref} aria-labelledby="export-title"
        className="m-auto w-[min(56rem,95vw)] max-h-[90vh] overflow-y-auto rounded-lg bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-900/50">
        <header className="flex items-center justify-between border-b px-5 py-3">
          <h2 id="export-title" className="text-lg font-semibold">Export expenses</h2>
          <button type="button" onClick={() => ref.current?.close()} className="px-2 py-1 text-slate-600">Close</button>
        </header>
        <div className="grid gap-5 p-5 md:grid-cols-[16rem_1fr]">
          <fieldset disabled={busy} className="space-y-4 text-sm">
            <div role="radiogroup" aria-label="Format">
              {(Object.keys(formats) as Format[]).map((f) => (
                <label key={f} className="flex gap-2 py-1">
                  <input type="radio" name="format" checked={format === f} onChange={() => setFormat(f)} />
                  <span><b>{formats[f].label}</b><span className="block text-slate-500">{formats[f].hint}</span></span>
                </label>
              ))}
            </div>
            <label className="block">Start date<input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={field} /></label>
            <label className="block">End date<input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={field} /></label>
            <div>
              <div className="flex justify-between">
                <span>Categories</span>
                <span className="space-x-2 text-emerald-800">
                  <button type="button" onClick={() => setExcluded([])}>All</button>
                  <button type="button" onClick={() => setExcluded(categories)}>None</button>
                </span>
              </div>
              {categories.map((c) => (
                <label key={c} className="flex gap-2 py-0.5">
                  <input type="checkbox" checked={!excluded.includes(c)}
                    onChange={() => setExcluded((x) => (x.includes(c) ? x.filter((v) => v !== c) : [...x, c]))} />
                  {c}
                </label>
              ))}
            </div>
            <label className="block">File name<input value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
          </fieldset>
          <section className="min-w-0">
            <p className="mb-2 text-sm" aria-live="polite">
              <b>{rows.length}</b> of {expenses.length} records, total <b className="tabular-nums">{totalOf(rows).toFixed(2)}</b>
            </p>
            {badRange ? (
              <p className="text-sm text-red-700">The start date is after the end date. Change one of them.</p>
            ) : rows.length === 0 ? (
              <p className="text-sm text-slate-600">No expenses match. Widen the dates or select more categories.</p>
            ) : (
              <div className="max-h-96 overflow-auto rounded border">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-100">
                    <tr>{["Date", "Category", "Amount", "Description"].map((h) => <th key={h} className="px-2 py-1.5">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, PREVIEW_LIMIT).map((e, i) => (
                      <tr key={i} className="border-t">
                        <td className="whitespace-nowrap px-2 py-1">{e.date}</td>
                        <td className="px-2 py-1">{e.category}</td>
                        <td className="px-2 py-1 text-right tabular-nums">{e.amount.toFixed(2)}</td>
                        <td className="px-2 py-1">{e.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {rows.length > PREVIEW_LIMIT && <p className="mt-1 text-xs text-slate-500">Showing the first {PREVIEW_LIMIT}. All {rows.length} will be exported.</p>}
          </section>
        </div>
        <footer className="flex items-center justify-between gap-3 border-t px-5 py-3">
          <p role="status" className="text-sm">{message}</p>
          <button type="button" onClick={runExport} disabled={busy || badRange || rows.length === 0}
            className="rounded-md bg-emerald-700 px-4 py-2 font-medium text-white disabled:opacity-50">
            {busy ? "Exporting…" : `Export ${rows.length} records`}
          </button>
        </footer>
      </dialog>
    </>
  );
}
