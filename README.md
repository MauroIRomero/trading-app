# Trading App

A small, mobile-first stock app built with React, TypeScript and a Node WebSocket server.

> All market data is simulated. Prices move randomly and the history charts are generated, so nothing here reflects real markets.

## Features

- **Live stock list** with each stock's name, price and daily change, updated every second.
- **Stock detail** with the live price and a history chart for 1D, 1W, 1M, 1Y and 5Y.
- **Chart readout:** hover, drag or use the keyboard to see the price, time and change at any point.
- **Watchlist:** star stocks to keep them in their own tab.
- **Light and dark mode**, following your system setting until you choose one.

The watchlist and theme choice are saved in your browser.

## Requirements

Node.js 22.22.2+, 24.15+ or 26+.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:5173. This starts both the web app and the API server (port 4000).

To try it on a phone on the same Wi-Fi network, open the `Network` address that Vite prints. This also means other devices on your network can reach the dev server.

Using the chart with a keyboard: focus it with Tab, then use Left/Right to move one point, Home/End to jump to either end, and Escape to clear.

## Scripts

| Command              | What it does                                  |
| -------------------- | --------------------------------------------- |
| `npm run dev`        | Web app and API server together               |
| `npm run dev:web`    | Web app only                                  |
| `npm run dev:api`    | API server only                               |
| `npm test`           | Run all tests once                            |
| `npm run test:watch` | Run tests in watch mode                       |
| `npm run build`      | Type check and build the web app into `dist/` |

Run a single test file with `npx vitest run src/components/StockList.test.tsx`.

`npm run build` covers the web app only. There is no production setup for the server yet.

## How it works

The browser talks only to Vite, which forwards two paths to the Node server:

- `/ws`: a WebSocket that pushes the full stock list every second.
- `/api/history?symbol=AAPL&period=1W`: price history for one stock.

```
server/       API and WebSocket server; price and history simulation
src/          React app (components, hooks, formatting)
specs/        Feature specs, plans and verification records
```

Tests use Vitest and React Testing Library, and sit next to the files they cover.

To use real market data, replace the simulation in `server/`. The web app only depends on the two paths above and the types in `src/types.ts`.
