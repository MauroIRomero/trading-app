# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # web (Vite, :5173) + API/socket server (tsx watch, :4000) together
npm run dev:web    # Vite only
npm run dev:api    # server only
npm test           # vitest run (all tests)
npm run test:watch # vitest watch mode
npx vitest run src/components/StockList.test.tsx   # single test file
npx vitest run -t "filters to the watchlist"       # single test by name
npm run build      # tsc --noEmit && vite build (type check is the only "lint")
```

There is no linter configured; `tsc --noEmit` (strict) is the static check.

## Architecture

Two processes, one origin: the browser talks only to Vite, which proxies `/api` (HTTP) and `/ws` (WebSocket) to the Node server on `:4000` (see `vite.config.ts`). Client code therefore uses relative URLs (`/api/history?...`, `ws://${location.host}/ws`) — keep it that way.

- **`server/`** (run with `tsx`, no build step): `index.ts` is only wiring (http server + `ws` on path `/ws`, 1s tick loop broadcasting the full `Stock[]` array as JSON). All logic lives in `market.ts` (simulated prices via `tick`, deterministic seeded history via `generateHistory`). There is no real market data; swapping in a provider should only touch `server/`.
- **`src/types.ts`** is shared by client and server (server imports from `../src/types`). `PERIODS` is the single source for chart periods; server's `PERIOD_CONFIG` in `market.ts` must have a matching key for each.
- **Client data flow**: `App.tsx` owns state: `useStocks` (socket + auto-reconnect, replaces the whole stock array on every message) and `useWatchlist` (symbols persisted in localStorage under `watchlist`). The selected stock is stored as a *symbol* and re-looked-up from the live array each render, so the detail view gets live prices. There is no router; list/detail is switched with state.
- **Styling**: one plain `src/styles.css` with design tokens in `:root` (light theme plus a `:root[data-theme='dark']` override; `useTheme` sets `data-theme` on `<html>` and an inline script in `index.html` sets it before first paint — keep both in sync; Figtree font self-hosted via `@fontsource-variable/figtree`, imported in `main.tsx`). Gain/loss colours are only for price changes and always paired with a +/− sign. `src/format.ts` holds all price/percent formatting; `Stock.previousClose` drives the daily change in the list.
- **`StockDetail`** fetches history only when symbol/period changes (not on price ticks) — don't add the live price to its effect deps.

## Testing conventions

Vitest + jsdom + React Testing Library (`globals: true`, setup in `src/setupTests.ts`). Each source file has a colocated `*.test.ts(x)`. Exceptions: `main.tsx`, `server/index.ts` (pure wiring), `types.ts`, `styles.css`. Tests mock the socket via a fake `WebSocket` class stubbed with `vi.stubGlobal`, and mock `fetchHistory`/`useStocks` with `vi.spyOn` on the module namespace.
