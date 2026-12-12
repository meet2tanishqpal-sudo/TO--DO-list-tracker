# Moneta Expense Tracker

A lightweight, responsive personal expense tracker built with vanilla JavaScript, HTML, and CSS. No framework or third-party runtime dependencies are required.

## Features

- Add and delete expenses with a category, date, and amount.
- Review monthly totals, recent transactions, and weekly spending.
- Filter transactions by category and set a monthly budget.
- Choose INR, USD, EUR, or GBP as the display currency.
- Export all expenses as a CSV file.
- Save expenses and preferences in the browser's local storage.

## Run locally

Requires Node.js 18 or newer.

```sh
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Verify

```sh
npm test
npm run build
```

The build command checks the JavaScript modules for syntax errors. The tests cover expense validation, deletion, monthly totals, weekly grouping, and persistence.

## Privacy

Expense data stays in the browser's local storage until the user exports it. Clearing browser storage removes saved entries.
