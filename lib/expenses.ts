export const CATEGORIES = ["Food", "Transportation", "Entertainment", "Shopping", "Bills", "Other"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_COLORS: Record<Category, string> = {
  Food: "#B45309",
  Transportation: "#1D4ED8",
  Entertainment: "#7E22CE",
  Shopping: "#BE185D",
  Bills: "#0F766E",
  Other: "#64748B",
};

export const CURRENCIES = ["USD", "PKR", "EUR", "GBP"] as const;
export type Currency = (typeof CURRENCIES)[number];

export type Expense = { id: string; date: string; amount: number; category: Category; description: string };
export type ExpenseInput = Omit<Expense, "id">;
export type FormValues = { date: string; amount: string; category: Category; description: string };

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const money = (n: number, c: Currency) => new Intl.NumberFormat("en-US", { style: "currency", currency: c }).format(n);

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const monthKey = (iso: string) => iso.slice(0, 7);
export const shiftMonth = (key: string, n: number) => {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
export const monthLabel = (key: string, short = false) =>
  new Date(`${key}-01T00:00:00`).toLocaleString("en-US", short ? { month: "short" } : { month: "long", year: "numeric" });
export const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export function validate(v: FormValues) {
  const e: Partial<Record<keyof FormValues, string>> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || isNaN(Date.parse(v.date))) e.date = "Choose a valid date.";
  const a = v.amount.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(a) || Number(a) <= 0) e.amount = "Enter an amount above 0, with up to 2 decimals.";
  else if (Number(a) > 1e9) e.amount = "That amount is too large.";
  const d = v.description.trim();
  if (!d) e.description = "Add a short description.";
  else if (d.length > 80) e.description = "Keep it under 80 characters.";
  return e;
}

const csvCell = (s: string) => `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;

export function exportCSV(rows: Expense[]) {
  const lines = ["Date,Category,Description,Amount", ...rows.map((r) => [r.date, r.category, csvCell(r.description), r.amount.toFixed(2)].join(","))];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `expenses-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function sampleExpenses(): Expense[] {
  const now = new Date();
  const rows: [number, Category, number, string][] = [
    [0, "Food", 14.5, "Lunch with friends"], [1, "Transportation", 8, "Ride to campus"], [2, "Bills", 60, "Internet"],
    [4, "Shopping", 42.99, "Headphones"], [6, "Entertainment", 15, "Movie night"], [9, "Food", 38.2, "Groceries"],
    [14, "Bills", 120, "Electricity"], [21, "Food", 22, "Dinner out"], [28, "Shopping", 75, "Shoes"],
    [35, "Transportation", 30, "Fuel"], [42, "Entertainment", 25, "Concert ticket"], [50, "Food", 64, "Groceries"],
    [58, "Bills", 60, "Internet"], [70, "Other", 20, "Gift"], [85, "Food", 45, "Groceries"], [100, "Transportation", 18, "Bus pass"],
  ];
  return rows.map(([ago, category, amount, description]) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
    const date = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return { id: uid(), date, amount, category, description };
  });
}
