"use client";
import { useCallback, useRef, useState } from "react";
import Dashboard from "@/components/Dashboard";
import ExpensesView from "@/components/ExpensesView";
import ExpenseModal from "@/components/ExpenseModal";
import { useExpenses } from "@/hooks/useExpenses";
import { CURRENCIES, Currency, Expense, ExpenseInput, sampleExpenses } from "@/lib/expenses";

type View = "dashboard" | "expenses";
const TABS: { id: View; label: string }[] = [{ id: "dashboard", label: "Dashboard" }, { id: "expenses", label: "Expenses" }];

export default function Home() {
  const { expenses, status, loadError, saveFailed, currency, setCurrency, add, addMany, update, remove } = useExpenses();
  const [view, setView] = useState<View>("dashboard");
  const [modal, setModal] = useState<{ expense?: Expense } | null>(null);
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const notify = useCallback((m: string) => {
    setToast(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2500);
  }, []);
  const closeModal = useCallback(() => setModal(null), []);

  const save = (v: ExpenseInput) => {
    if (modal?.expense) { update(modal.expense.id, v); notify("Expense updated"); }
    else { add(v); notify("Expense added"); }
    setModal(null);
  };

  const currencySelect = (
    <select className="field w-auto" aria-label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
      {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
    </select>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[14rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col justify-between border-r border-line bg-white px-5 py-8 lg:flex">
        <div>
          <p className="text-xl font-semibold tracking-tight">Tally</p>
          <nav className="mt-8 space-y-1" aria-label="Main">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setView(t.id)} aria-current={view === t.id ? "page" : undefined}
                className={`block w-full rounded-md px-3 py-2 text-left text-sm font-medium ${view === t.id ? "bg-brand text-white" : "hover:bg-paper"}`}>{t.label}</button>
            ))}
          </nav>
        </div>
        {currencySelect}
      </aside>

      <div>
        <header className="flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
          <p className="text-lg font-semibold">Tally</p>
          {currencySelect}
        </header>

        <main className="mx-auto max-w-3xl px-4 pb-28 pt-6 lg:px-10 lg:pt-10">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-2xl font-semibold tracking-tight">{view === "dashboard" ? "Dashboard" : "Expenses"}</h1>
            <button className="btn-primary" onClick={() => setModal({})}>Add expense</button>
          </div>

          {loadError && <p role="alert" className="mb-6 rounded-md bg-amber-50 p-3 text-sm text-amber-900">Saved data couldn&apos;t be read, so you&apos;re starting fresh. A copy of the old data is kept in your browser storage under &quot;tally:expenses:v1:backup&quot;.</p>}
          {saveFailed && <p role="alert" className="mb-6 rounded-md bg-red-50 p-3 text-sm text-danger">Changes can&apos;t be saved in this browser. Storage may be full or blocked. Export a CSV to keep your data.</p>}

          {status === "loading" ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading expenses">
              <div className="h-40 animate-pulse rounded-lg bg-line/60" />
              <div className="h-24 animate-pulse rounded-lg bg-line/60" />
            </div>
          ) : view === "dashboard" ? (
            <Dashboard expenses={expenses} currency={currency} onAdd={() => setModal({})} onSample={() => { addMany(sampleExpenses()); notify("Sample data loaded"); }} />
          ) : (
            <ExpensesView expenses={expenses} currency={currency} onAdd={() => setModal({})} onEdit={(e) => setModal({ expense: e })}
              onDelete={(id) => { remove(id); notify("Expense deleted"); }} onNotify={notify} />
          )}
        </main>

        <nav className="fixed inset-x-0 bottom-0 grid grid-cols-2 border-t border-line bg-white lg:hidden" aria-label="Main">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setView(t.id)} aria-current={view === t.id ? "page" : undefined}
              className={`py-4 text-sm font-medium ${view === t.id ? "text-brand" : "text-mute"}`}>{t.label}</button>
          ))}
        </nav>
      </div>

      {modal && <ExpenseModal expense={modal.expense} onSave={save} onClose={closeModal} />}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 lg:bottom-6">
        {toast && <p className="rounded-md bg-ink px-4 py-2 text-sm text-white shadow-lg">{toast}</p>}
      </div>
    </div>
  );
}
