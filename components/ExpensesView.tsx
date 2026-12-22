"use client";
import { useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_COLORS, Currency, Expense, dayLabel, exportCSV, money } from "@/lib/expenses";

type Props = {
  expenses: Expense[]; currency: Currency;
  onAdd: () => void; onEdit: (e: Expense) => void; onDelete: (id: string) => void; onNotify: (m: string) => void;
};

export default function ExpensesView({ expenses, currency, onAdd, onEdit, onDelete, onNotify }: Props) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const active = q !== "" || cat !== "All" || from !== "" || to !== "";
  const badRange = from !== "" && to !== "" && from > to;
  const clear = () => { setQ(""); setCat("All"); setFrom(""); setTo(""); };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return expenses
      .filter((e) => (!needle || e.description.toLowerCase().includes(needle) || e.category.toLowerCase().includes(needle))
        && (cat === "All" || e.category === cat) && (!from || e.date >= from) && (!to || e.date <= to))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [expenses, q, cat, from, to]);

  const groups = useMemo(() => {
    const m = new Map<string, Expense[]>();
    filtered.forEach((e) => m.set(e.date, [...(m.get(e.date) ?? []), e]));
    return Array.from(m.entries());
  }, [filtered]);

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  if (expenses.length === 0) {
    return (
      <section className="rounded-lg border border-dashed border-line bg-white p-10 text-center">
        <h2 className="text-lg font-semibold">No expenses yet</h2>
        <p className="mt-1 text-sm text-mute">Expenses you add will be listed here.</p>
        <button className="btn-primary mt-5" onClick={onAdd}>Add expense</button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input className="field sm:col-span-2 lg:col-span-4" type="search" placeholder="Search description or category" aria-label="Search expenses" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field" aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option>All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input type="date" className="field" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className="field" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} />
        <button className="btn-ghost" onClick={clear} disabled={!active}>Clear filters</button>
      </div>
      {badRange && <p role="alert" className="text-sm text-danger">The start date is after the end date.</p>}

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-mute" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "expense" : "expenses"}, <span className="font-semibold text-ink tabular-nums">{money(total, currency)}</span> total
        </p>
        <button className="btn-ghost" disabled={filtered.length === 0} onClick={() => { exportCSV(filtered); onNotify(`Exported ${filtered.length} to CSV`); }}>Export CSV</button>
      </div>

      {filtered.length === 0 ? (
        <section className="rounded-lg border border-dashed border-line bg-white p-8 text-center">
          <p className="font-medium">No expenses match these filters</p>
          <button className="btn-ghost mt-3" onClick={clear}>Clear filters</button>
        </section>
      ) : (
        <div className="space-y-6">
          {groups.map(([date, items]) => (
            <section key={date}>
              <h3 className="border-b border-line pb-1 text-sm font-medium text-mute">{dayLabel(date)}</h3>
              <ul className="divide-y divide-line">
                {items.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: CATEGORY_COLORS[e.category] }} aria-hidden />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{e.description}</p>
                        <p className="text-xs text-mute">{e.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold tabular-nums">{money(e.amount, currency)}</span>
                      {confirmId === e.id ? (
                        <span className="flex items-center gap-1 text-sm">
                          <button className="rounded px-2 py-1.5 font-medium text-danger hover:bg-paper" onClick={() => { onDelete(e.id); setConfirmId(null); }}>Yes, delete</button>
                          <button className="rounded px-2 py-1.5 hover:bg-paper" onClick={() => setConfirmId(null)}>Keep</button>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-sm">
                          <button className="rounded px-2 py-1.5 hover:bg-paper" onClick={() => onEdit(e)} aria-label={`Edit ${e.description}`}>Edit</button>
                          <button className="rounded px-2 py-1.5 text-danger hover:bg-paper" onClick={() => setConfirmId(e.id)} aria-label={`Delete ${e.description}`}>Delete</button>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
