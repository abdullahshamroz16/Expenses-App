"use client";
import { useEffect, useState } from "react";
import { CATEGORIES, Category, Expense, ExpenseInput, FormValues, todayISO, validate } from "@/lib/expenses";

type Props = { expense?: Expense; onSave: (v: ExpenseInput) => void; onClose: () => void };

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-sm text-danger">{error}</span>}
    </label>
  );
}

export default function ExpenseModal({ expense, onSave, onClose }: Props) {
  const [v, setV] = useState<FormValues>({
    date: expense?.date ?? todayISO(),
    amount: expense ? String(expense.amount) : "",
    category: expense?.category ?? "Food",
    description: expense?.description ?? "",
  });
  const [submitted, setSubmitted] = useState(false);
  const errors = validate(v);
  const err = (k: keyof FormValues) => (submitted ? errors[k] : undefined);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    onSave({ date: v.date, amount: Math.round(Number(v.amount) * 100) / 100, category: v.category, description: v.description.trim() });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} noValidate role="dialog" aria-modal="true" aria-label={expense ? "Edit expense" : "Add expense"}
        className="w-full max-w-md space-y-4 rounded-t-xl bg-white p-6 shadow-xl sm:rounded-xl">
        <h2 className="text-lg font-semibold">{expense ? "Edit expense" : "Add expense"}</h2>
        <Field label="Amount" error={err("amount")}>
          <input className="field" inputMode="decimal" placeholder="0.00" autoFocus value={v.amount} aria-invalid={!!err("amount")}
            onChange={(e) => setV({ ...v, amount: e.target.value })} />
        </Field>
        <Field label="Description" error={err("description")}>
          <input className="field" placeholder="What was it for?" value={v.description} aria-invalid={!!err("description")}
            onChange={(e) => setV({ ...v, description: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <select className="field" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value as Category })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Date" error={err("date")}>
            <input type="date" className="field" value={v.date} aria-invalid={!!err("date")} onChange={(e) => setV({ ...v, date: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary">{expense ? "Save changes" : "Add expense"}</button>
        </div>
      </form>
    </div>
  );
}
