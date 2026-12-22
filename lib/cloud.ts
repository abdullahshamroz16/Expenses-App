export type Row = { date: string; category: string; amount: number; description: string };
export type Template = "tax" | "monthly" | "category";
export type Entry = { at: string; action: string; template: string; count: number };

export const templates: Record<Template, string> = { tax: "Tax report", monthly: "Monthly summary", category: "Category analysis" };

export function buildReport(rows: Row[], t: Template): (string | number)[][] {
  if (t === "tax")
    return [["Date", "Category", "Description", "Amount"], ...[...rows].sort((a, b) => a.date.localeCompare(b.date)).map((r) => [r.date, r.category, r.description, r.amount.toFixed(2)])];
  const groups = new Map<string, { n: number; total: number }>();
  for (const r of rows) {
    const key = t === "monthly" ? r.date.slice(0, 7) : r.category;
    const g = groups.get(key) ?? { n: 0, total: 0 };
    groups.set(key, { n: g.n + 1, total: g.total + r.amount });
  }
  return [[t === "monthly" ? "Month" : "Category", "Expenses", "Total"], ...Array.from(groups).sort().map(([k, g]) => [k, g.n, g.total.toFixed(2)])];
}

export const toCsv = (table: (string | number)[][]) =>
  table.map((row) => row.map((v) => {
    const s = String(v);
    return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  }).join(",")).join("\r\n");
