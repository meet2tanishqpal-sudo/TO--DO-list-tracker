export const CATEGORIES = [
  { name: "Food & drink", icon: "☕", slug: "food" },
  { name: "Transport", icon: "↗", slug: "transport" },
  { name: "Shopping", icon: "◇", slug: "shopping" },
  { name: "Bills", icon: "⌂", slug: "bills" },
  { name: "Health", icon: "＋", slug: "health" },
  { name: "Entertainment", icon: "♫", slug: "entertainment" },
  { name: "Other", icon: "✳", slug: "other" },
];

export function monthKey(date) {
  if (typeof date === "string") return date.slice(0, 7);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0");
}

export function addExpense(expenses, expense) {
  const amount = Number(expense.amount);
  if (!expense.name || !expense.name.trim()) throw new Error("An expense name is required.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter an amount greater than zero.");
  if (!expense.date || Number.isNaN(new Date(expense.date + "T12:00:00").getTime())) throw new Error("Choose a valid date.");
  if (!CATEGORIES.some((category) => category.name === expense.category)) throw new Error("Choose a valid category.");
  const id = expense.id || (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
  return [{ id, name: expense.name.trim(), amount, category: expense.category, date: expense.date }, ...expenses];
}

export function deleteExpense(expenses, id) {
  return expenses.filter((expense) => expense.id !== id);
}

export function getMonthExpenses(expenses, month) {
  return expenses.filter((expense) => monthKey(expense.date) === month);
}

export function getTotal(expenses) {
  return expenses.reduce((total, expense) => total + Number(expense.amount), 0);
}

export function getWeeklyTotals(expenses, month) {
  const totals = [0, 0, 0, 0];
  for (const expense of getMonthExpenses(expenses, month)) {
    const day = Number(expense.date.slice(-2));
    totals[Math.min(3, Math.floor((day - 1) / 7))] += Number(expense.amount);
  }
  return totals;
}

export function loadState(storage) {
  try {
    const value = JSON.parse(storage.getItem("moneta-state") || "{}");
    return {
      expenses: Array.isArray(value.expenses) ? value.expenses : [],
      budget: Number.isFinite(Number(value.budget)) && Number(value.budget) >= 0 ? Number(value.budget) : 0,
      currency: ["INR", "USD", "EUR", "GBP"].includes(value.currency) ? value.currency : "INR",
    };
  } catch {
    return { expenses: [], budget: 0, currency: "INR" };
  }
}

export function saveState(storage, state) {
  storage.setItem("moneta-state", JSON.stringify(state));
}
