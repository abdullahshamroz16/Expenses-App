"use client";
import { useMemo } from "react";
import { CATEGORIES, CATEGORY_COLORS, Category, Currency, Expense, dayLabel, money, monthKey, monthLabel, shiftMonth, todayISO } from "@/lib/expenses";
import ExportDialog from "@/components/export/ExportDialog";

type Props = { expenses: Expense[]; currency: Currency; onAdd: () => void; onSample: () => void };
const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export default function Dashboard({ expenses, currency, onAdd, onSample }: Props) {
  const s = useMemo(() => {
    const today = todayISO(), cur = monthKey(today), prev = shiftMonth(cur, -1);
    const byMonth: Record<string, number> = {};
    const cats = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>;
    let all = 0;
    for (const e of expenses) {
      const k = monthKey(e.date);
      all += e.amount;
      byMonth[k] = (byMonth[k] ?? 0) + e.amount;
      if (k === cur) cats[e.category] += e.amount;
    }
    const month = byMonth[cur] ?? 0;
    return {
      cur, month, last: byMonth[prev] ?? 0, all,
      avg: month / Number(today.slice(8)),
      ranked: CATEGORIES.map((c) => ({ c, v: cats[c] })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v),
      trend: [-5, -4, -3, -2, -1, 0].map((n) => { const k = shiftMonth(cur, n); return { k, v: byMonth[k] ?? 0 }; }),
      recent: [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    };
  }, [expenses]);

  if (expenses.length === 0) {
    return (
      <section className="rounded-lg border border-dashed border-line bg-white p-10 text-center">
        <h2 className="text-lg font-semibold">No expenses yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-mute">Add your first expense and this page will show where your money goes each month.</p>
        <div className="mt-5 flex justify-center gap-2">
          <button className="btn-primary" onClick={onAdd}>Add your first expense</button>
          <button className="btn-ghost" onClick={onSample}>Load sample data</button>
        </div>
      </section>
    );
  }

  const delta = s.last > 0 ? ((s.month - s.last) / s.last) * 100 : null;
  const deltaText = delta === null ? "No spending recorded last month." : `${Math.abs(Math.round(delta))}% ${delta >= 0 ? "above" : "below"} last month's ${money(s.last, currency)}.`;
  const max = Math.max(...s.trend.map((t) => t.v), 1);
  const stats: [string, string][] = [
    ["All-time spending", money(s.all, currency)],
    ["Expenses logged", String(expenses.length)],
    ["Daily average this month", money(s.avg, currency)],
    ["Largest category this month", s.ranked[0]?.c ?? "None yet"],
  ];

  return (
    <div className="space-y-10">
      <div className="flex justify-end">
        <ExportDialog expenses={expenses} />
      </div>

      <section aria-labelledby="month-heading">
        <p id="month-heading" className="text-sm text-mute">Spent in {monthLabel(s.cur)}</p>
        <p className="mt-1 text-5xl font-semibold tabular-nums tracking-tight">{money(s.month, currency)}</p>
        <p className="mt-2 text-sm text-mute">{deltaText}</p>
        {s.month > 0 ? (
          <>
            <div className="mt-6 flex h-4 overflow-hidden rounded-full bg-line" role="img" aria-label="Share of this month's spending by category">
              {s.ranked.map((r) => <div key={r.c} style={{ width: `${(r.v / s.month) * 100}%`, background: CATEGORY_COLORS[r.c] }} />)}
            </div>
            <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {s.ranked.map((r) => (
                <li key={r.c} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[r.c] }} />{r.c}</span>
                  <span className="tabular-nums text-mute">{money(r.v, currency)} ({Math.round((r.v / s.month) * 100)}%)</span>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="mt-6 text-sm text-mute">Nothing spent this month yet.</p>}
      </section>

      <dl className="grid grid-cols-2 gap-y-6 border-t border-line pt-6 lg:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k}><dt className="text-sm text-mute">{k}</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>

      <section aria-labelledby="trend-heading" className="border-t border-line pt-6">
        <h2 id="trend-heading" className="text-base font-semibold">Last six months</h2>
        <div className="mt-4 flex h-48 items-stretch gap-3">
          {s.trend.map((t) => (
            <div key={t.k} className="flex flex-1 flex-col items-center gap-1" title={`${monthLabel(t.k)}: ${money(t.v, currency)}`}>
              <span className="text-xs tabular-nums text-mute">{t.v > 0 ? compact(t.v) : ""}</span>
              <div className="flex w-full flex-1 items-end">
                <div className="w-full rounded-t" style={{ height: `${t.v > 0 ? Math.max((t.v / max) * 100, 3) : 0}%`, background: t.k === s.cur ? "#2F5D50" : "#B7C4BD" }} />
              </div>
              <span className="text-xs">{monthLabel(t.k, true)}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="recent-heading" className="border-t border-line pt-6">
        <h2 id="recent-heading" className="text-base font-semibold">Latest expenses</h2>
        <ul className="mt-2 divide-y divide-line">
          {s.recent.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{e.description}</p>
                <p className="text-xs text-mute">{dayLabel(e.date)} in {e.category}</p>
              </div>
              <span className="text-sm font-semibold tabular-nums">{money(e.amount, currency)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}