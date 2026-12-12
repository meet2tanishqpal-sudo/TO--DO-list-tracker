import { CATEGORIES, addExpense, deleteExpense, getMonthExpenses, getTotal, getWeeklyTotals, loadState, monthKey, saveState } from "./expenseStore.js";

const state = loadState(localStorage);
const now = new Date();
let displayMonth = new Date(now.getFullYear(), now.getMonth(), 1);
let categoryFilter = "all";
let showAll = false;
let toastTimer;

const byId = (id) => document.getElementById(id);
const todayString = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
};
const currencySymbol = () => new Intl.NumberFormat(undefined, { style: "currency", currency: state.currency, maximumFractionDigits: 0 }).formatToParts(0).find((part) => part.type === "currency")?.value ?? state.currency;
const money = (amount) => new Intl.NumberFormat(undefined, { style: "currency", currency: state.currency, maximumFractionDigits: 2 }).format(amount);
const monthLabel = (date, options = { month: "long" }) => new Intl.DateTimeFormat(undefined, options).format(date);
const categoryInfo = (name) => CATEGORIES.find((category) => category.name === name) ?? CATEGORIES.at(-1);

function persist() { saveState(localStorage, state); }
function showToast(message) {
  const toast = byId("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}
function setCurrencyLabels() {
  byId("form-currency").textContent = currencySymbol();
  byId("budget-form-currency").textContent = currencySymbol();
}
function renderTransactions() {
  const list = byId("transaction-list");
  const all = getMonthExpenses(state.expenses, monthKey(displayMonth))
    .filter((expense) => categoryFilter === "all" || expense.category === categoryFilter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const visible = showAll ? all : all.slice(0, 5);
  byId("transaction-subtitle").textContent = all.length ? `${all.length} ${all.length === 1 ? "expense" : "expenses"} this month.` : "Your latest spending, all together.";
  byId("view-all-button").hidden = all.length <= 5;
  byId("view-all-button").innerHTML = showAll ? 'Show less <span>↑</span>' : 'View all <span>→</span>';
  if (!visible.length) {
    list.innerHTML = `<div class="empty-state"><div><div class="empty-icon">✳</div><strong>${categoryFilter === "all" ? "A fresh start." : "Nothing in this category yet."}</strong>${categoryFilter === "all" ? "Add your first expense to see your spending here." : "Try another category or add a new expense."}</div></div>`;
    return;
  }
  list.innerHTML = visible.map((expense) => {
    const category = categoryInfo(expense.category);
    const date = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(`${expense.date}T12:00:00`));
    return `<div class="transaction-row"><div class="category-icon ${category.slug}">${category.icon}</div><div class="transaction-info"><div class="transaction-name">${escapeHtml(expense.name)}</div><div class="transaction-meta">${escapeHtml(expense.category)} · ${date}</div></div><div class="transaction-end"><span class="transaction-amount">−${money(expense.amount)}</span><button class="delete-button" data-delete="${escapeHtml(expense.id)}" aria-label="Delete ${escapeHtml(expense.name)}" title="Delete expense">×</button></div></div>`;
  }).join("");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function renderBudget(monthExpenses) {
  const total = getTotal(monthExpenses);
  const remaining = state.budget - total;
  byId("budget-remaining").textContent = money(Math.max(0, remaining));
  byId("budget-total-copy").textContent = `of ${money(state.budget)}`;
  byId("budget-spent-copy").textContent = `${money(total)} spent`;
  const fill = byId("budget-fill");
  const percent = state.budget > 0 ? Math.min(100, total / state.budget * 100) : 0;
  fill.style.width = `${percent}%`;
  fill.classList.toggle("over", total > state.budget && state.budget > 0);
  byId("budget-message").textContent = state.budget <= 0 ? "Set a monthly budget to stay on track." : total > state.budget ? `You’re ${money(total - state.budget)} over your budget.` : `${Math.round(percent)}% of your budget used. You’ve got this.`;
}
function renderChart(monthExpenses) {
  const weekly = getWeeklyTotals(state.expenses, monthKey(displayMonth));
  const max = Math.max(...weekly, 1);
  const currencyCompact = (value) => new Intl.NumberFormat(undefined, { style: "currency", currency: state.currency, notation: "compact", maximumFractionDigits: 0 }).format(value);
  byId("chart-y-labels").innerHTML = [max, max * 2 / 3, max / 3, 0].map(currencyCompact).map((value) => `<span>${value}</span>`).join("");
  byId("bar-chart").innerHTML = weekly.map((value, index) => `<div class="bar-group" title="Week ${index + 1}: ${money(value)}"><div class="bar ${index === Math.min(Math.floor((now.getDate() - 1) / 7), 3) && monthKey(displayMonth) === monthKey(now) ? "accent" : ""}" style="height:${Math.max(value > 0 ? 5 : 0, value / max * 100)}%"></div></div>`).join("");
  byId("chart-total").textContent = money(getTotal(monthExpenses));
  byId("chart-month-label").textContent = monthLabel(displayMonth, { month: "short", year: "numeric" });
  byId("month-control").setAttribute("aria-label", `Show previous month. Currently ${monthLabel(displayMonth, { month: "long", year: "numeric" })}`);
}
function render() {
  const key = monthKey(displayMonth);
  const monthExpenses = getMonthExpenses(state.expenses, key);
  const total = getTotal(monthExpenses);
  byId("month-heading").textContent = monthLabel(displayMonth);
  byId("month-total").textContent = money(total);
  byId("expense-count-label").textContent = monthExpenses.length ? `${monthExpenses.length} ${monthExpenses.length === 1 ? "expense" : "expenses"} recorded this month` : "Your spending, all in one place";
  renderBudget(monthExpenses);
  renderTransactions();
  renderChart(monthExpenses);
}
function populateCategories() {
  const options = CATEGORIES.map(({ name }) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("");
  byId("expense-category").innerHTML = options;
  byId("category-filter").innerHTML = '<option value="all">All categories</option>' + options;
}
function openExpenseDialog() {
  byId("expense-form").reset();
  byId("expense-date").value = todayString();
  setCurrencyLabels();
  byId("expense-dialog").showModal();
  byId("expense-name").focus();
}

populateCategories();
byId("currency-select").value = state.currency;
setCurrencyLabels();
render();

byId("add-expense-button").addEventListener("click", openExpenseDialog);
byId("expense-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const expense = { name: form.get("name"), amount: form.get("amount"), category: form.get("category"), date: form.get("date") };
    state.expenses = addExpense(state.expenses, expense);
    if (monthKey(expense.date) !== monthKey(displayMonth)) displayMonth = new Date(`${expense.date}T12:00:00`);
    persist(); render();
    byId("expense-dialog").close();
    showToast("Expense added.");
  } catch (error) { showToast(error.message); }
});
byId("transaction-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;
  state.expenses = deleteExpense(state.expenses, button.dataset.delete);
  persist(); render(); showToast("Expense deleted.");
});
byId("category-filter").addEventListener("change", (event) => { categoryFilter = event.target.value; showAll = false; renderTransactions(); });
byId("view-all-button").addEventListener("click", () => { showAll = !showAll; renderTransactions(); });
byId("month-control").addEventListener("click", () => {
  if (monthKey(displayMonth) === monthKey(now)) return showToast("You’re viewing the current month.");
  displayMonth = new Date(displayMonth.getFullYear(), displayMonth.getMonth() - 1, 1); showAll = false; render();
});
byId("edit-budget-button").addEventListener("click", () => {
  byId("budget-input").value = state.budget || "";
  byId("budget-form-currency").textContent = currencySymbol();
  byId("budget-dialog").showModal(); byId("budget-input").focus();
});
byId("budget-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const budget = Number(byId("budget-input").value);
  if (!Number.isFinite(budget) || budget <= 0) return showToast("Enter a budget greater than zero.");
  state.budget = budget; persist(); render(); byId("budget-dialog").close(); showToast("Monthly budget saved.");
});
document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
document.querySelectorAll("dialog").forEach((dialog) => dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); }));
byId("currency-select").addEventListener("change", (event) => {
  state.currency = event.target.value; persist(); setCurrencyLabels(); render(); showToast(`Currency changed to ${state.currency}.`);
});
byId("export-button").addEventListener("click", () => {
  const rows = [["Date", "Expense", "Category", `Amount (${state.currency})`], ...state.expenses.map((expense) => [expense.date, expense.name, expense.category, expense.amount])];
  const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = "moneta-expenses.csv"; link.click(); URL.revokeObjectURL(url); showToast("Your CSV is ready.");
});
byId("view-all-button").hidden = true;
