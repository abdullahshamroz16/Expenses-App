"use client";
import { useCallback, useEffect, useState } from "react";
import { CURRENCIES, Currency, Expense, ExpenseInput, uid } from "@/lib/expenses";

const KEY = "tally:expenses:v1";
const CUR_KEY = "tally:currency";

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [currency, setCurrencyState] = useState<Currency>("USD");
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [loadError, setLoadError] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) throw new Error("bad shape");
          setExpenses(parsed);
        } catch {
          localStorage.setItem(KEY + ":backup", raw); // keep unreadable data instead of losing it
          setLoadError(true);
        }
      }
      const c = localStorage.getItem(CUR_KEY) as Currency | null;
      if (c && CURRENCIES.includes(c)) setCurrencyState(c);
    } catch {
      setLoadError(true);
    }
    setStatus("ready");
  }, []);

  useEffect(() => {
    if (status !== "ready") return;
    try {
      localStorage.setItem(KEY, JSON.stringify(expenses));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [expenses, status]);

  const setCurrency = useCallback((c: Currency) => {
    setCurrencyState(c);
    try { localStorage.setItem(CUR_KEY, c); } catch {}
  }, []);

  const add = useCallback((v: ExpenseInput) => setExpenses((p) => [{ ...v, id: uid() }, ...p]), []);
  const addMany = useCallback((list: Expense[]) => setExpenses((p) => [...list, ...p]), []);
  const update = useCallback((id: string, v: ExpenseInput) => setExpenses((p) => p.map((e) => (e.id === id ? { ...v, id } : e))), []);
  const remove = useCallback((id: string) => setExpenses((p) => p.filter((e) => e.id !== id)), []);

  return { expenses, status, loadError, saveFailed, currency, setCurrency, add, addMany, update, remove };
}
