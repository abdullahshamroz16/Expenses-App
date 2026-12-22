export type ExportExpense = { date: string; category: string; amount: number; description: string };
export type Format = "csv" | "json" | "pdf";
export type Filters = { start: string; end: string; categories: string[] };

// Dates are YYYY-MM-DD, so string comparison is chronological. Both ends are inclusive.
export function selectExpenses(all: ExportExpense[], f: Filters): ExportExpense[] {
  return all
    .filter((e) => {
      const day = e.date.slice(0, 10);
      return (!f.start || day >= f.start) && (!f.end || day <= f.end) && f.categories.includes(e.category);
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export const totalOf = (rows: ExportExpense[]) =>
  rows.reduce((cents, e) => cents + Math.round(e.amount * 100), 0) / 100;

export const safeName = (name: string) =>
  name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").trim().replace(/^\.+/, "") || "expenses";

const csvText = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? "'" + v : v).replace(/"/g, '""')}"`;

// Add a format by adding one entry here.
export const formats: Record<Format, { label: string; hint: string; build: (rows: ExportExpense[]) => Promise<Blob> }> = {
  csv: {
    label: "CSV",
    hint: "For Excel or Google Sheets",
    build: async (rows) => {
      const lines = rows.map((e) => [csvText(e.date), csvText(e.category), e.amount.toFixed(2), csvText(e.description)].join(","));
      return new Blob(["\uFEFF" + ["Date,Category,Amount,Description", ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    },
  },
  json: {
    label: "JSON",
    hint: "For backups or other programs",
    build: async (rows) => {
      const expenses = rows.map(({ date, category, amount, description }) => ({ date, category, amount, description }));
      return new Blob([JSON.stringify({ count: rows.length, total: totalOf(rows), expenses }, null, 2)], { type: "application/json" });
    },
  },
  pdf: {
    label: "PDF",
    hint: "For printing or sharing",
    build: async (rows) => {
      // Loaded only when needed, so the dashboard bundle stays small.
      const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
      const doc = new jsPDF();
      doc.text("Expense report", 14, 16);
      autoTable(doc, {
        startY: 22,
        head: [["Date", "Category", "Amount", "Description"]],
        body: rows.map((e) => [e.date, e.category, e.amount.toFixed(2), e.description]),
        foot: [["", "Total", totalOf(rows).toFixed(2), ""]],
        showFoot: "lastPage",
      });
      return doc.output("blob");
    },
  },
};

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
