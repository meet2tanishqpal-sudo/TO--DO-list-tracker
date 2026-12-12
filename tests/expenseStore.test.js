import test from "node:test";
import assert from "node:assert/strict";
import { addExpense, deleteExpense, getMonthExpenses, getTotal, getWeeklyTotals, loadState, saveState } from "../src/expenseStore.js";

const expense = (id, amount, date = "2026-12-05") => ({ id, name: "Expense " + id, amount, category: "Food & drink", date });

test("adds a trimmed, numeric expense and keeps newest first", () => {
  const result = addExpense([expense("old", 10)], { id: "new", name: "  Lunch  ", amount: "12.50", category: "Food & drink", date: "2026-12-12" });
  assert.equal(result[0].name, "Lunch");
  assert.equal(result[0].amount, 12.5);
  assert.equal(result[1].id, "old");
});

test("rejects invalid amount, missing name, date, or category", () => {
  for (const data of [
    { name: "Lunch", amount: 0, category: "Food & drink", date: "2026-12-12" },
    { name: " ", amount: 3, category: "Food & drink", date: "2026-12-12" },
    { name: "Lunch", amount: 3, category: "Food & drink", date: "not-a-date" },
    { name: "Lunch", amount: 3, category: "Mystery", date: "2026-12-12" },
  ]) assert.throws(() => addExpense([], data));
});

test("deletes only the matching expense", () => {
  const result = deleteExpense([expense("a", 2), expense("b", 3)], "a");
  assert.deepEqual(result.map(({ id }) => id), ["b"]);
});

test("filters and totals a month and groups its expenses into weeks", () => {
  const expenses = [expense("a", 12, "2026-12-01"), expense("b", 8, "2026-12-08"), expense("c", 20, "2026-12-31"), expense("d", 99, "2027-01-01")];
  const december = getMonthExpenses(expenses, "2026-12");
  assert.equal(getTotal(december), 40);
  assert.deepEqual(getWeeklyTotals(expenses, "2026-12"), [12, 8, 0, 20]);
});

test("saves and restores preferences safely", () => {
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const state = { expenses: [expense("a", 12)], budget: 1500, currency: "EUR" };
  saveState(storage, state);
  assert.deepEqual(loadState(storage), state);
  storage.setItem("moneta-state", "not json");
  assert.deepEqual(loadState(storage), { expenses: [], budget: 0, currency: "INR" });
});
