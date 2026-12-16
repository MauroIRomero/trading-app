# Verification: Chart scrub readout

Result: PASS
Date: 2026-12-16 (updated after the long-press fix and the user's manual checks)

Overall verdict: PASS. The long-press defect found in the last verifier run (finding 1) is fixed and covered by a test, and the user confirmed the manual checks, including the fix on mobile. This update was made by the orchestrator; `sdd-verifier` was not re-run. The optional screen-reader spot check (AC-13) was not specifically reported.

## Acceptance criteria

| AC    | Result                                                                                      | Evidence                                                                                                                                                                                                                                                                         |
| ----- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1  | PASS                                                                                        | `PriceChart.test.tsx:107`: after a mouse `pointermove`, the dot, the guide, the tooltip `$105.00` and `aria-valuenow=1` are all present. Code: `PriceChart.tsx:71-74`, `:93-95`.                                                                                                 |
| AC-2  | PASS                                                                                        | `nearestIndex` unit tests at `PriceChart.test.tsx:8-37`. Component test at `:116` (149 → 1, 151 → 2).                                                                                                                                                                            |
| AC-3  | PASS (code path)                                                                            | `PriceChart.test.tsx:125`: touch down, then moves, step valuenow 0 → 1 → 2 → 3, and the tooltip follows.                                                                                                                                                                         |
| AC-4  | PASS                                                                                        | `PriceChart.test.tsx:215`: `$105.00`, `+$5.00`, `+5.00%`, `change--up`.                                                                                                                                                                                                          |
| AC-5  | PASS                                                                                        | `PriceChart.test.tsx:227`: `−$2.50`, `−2.50%`, `change--down`.                                                                                                                                                                                                                   |
| AC-6  | PASS                                                                                        | `PriceChart.test.tsx:237`: `$0.00`, `0.00%`, no sign, `change--flat`.                                                                                                                                                                                                            |
| AC-7  | PASS                                                                                        | `format.test.ts` checks all five formats. The wiring is checked at `PriceChart.test.tsx:248`.                                                                                                                                                                                    |
| AC-8  | PASS                                                                                        | `PriceChart.test.tsx:139`: `pointerleave` removes the tooltip and the dot, and Low/High still show.                                                                                                                                                                              |
| AC-9  | PASS                                                                                        | Pointer up and pointer cancel clear the readout. Compat focus after a tap or a long press shows nothing (tests in `PriceChart.test.tsx`). Long-press fix on mobile confirmed by the user, 2026-12-16.                                                                            |
| AC-10 | PASS                                                                                        | `PriceChart.test.tsx:270`: a fresh chart selects the last point on Tab. The previous finding is fixed. `:170` does a touch down/move/up with no focus, moves `performance.now` past the window, then Tabs, and gets the tooltip with valuenow 3. Code: `PriceChart.tsx:145-151`. |
| AC-11 | PASS                                                                                        | `PriceChart.test.tsx:278`. `:304` checks that `preventDefault` is called on handled keys only.                                                                                                                                                                                   |
| AC-12 | PASS                                                                                        | `PriceChart.test.tsx:289`. Blur clears the selection and resets `lastPress` (`PriceChart.tsx:152-155`).                                                                                                                                                                          |
| AC-13 | PASS for the automated part; the optional screen-reader check was not specifically reported | `PriceChart.test.tsx:310` checks the exact `aria-valuetext` in words. `:320` checks that the description resolves to the hint.                                                                                                                                                   |
| AC-14 | PASS (manual, confirmed by the user, 2026-12-16)                                            | Component part: `PriceChart.test.tsx:258` checks the clamp at 0% and 100%. The earlier cosmetic note about the desktop corner still needs checking in the browser.                                                                                                               |
| AC-15 | PASS                                                                                        | `StockDetail.test.tsx` "clears the chart selection when the period changes". Also `PriceChart.test.tsx:327` and `:335`.                                                                                                                                                          |
| AC-16 | PASS                                                                                        | `StockDetail.test.tsx` "keeps the selected readout across live price ticks". Also `PriceChart.test.tsx:342`.                                                                                                                                                                     |
| AC-17 | PASS (manual, confirmed by the user, 2026-12-16)                                            | Code path: `touch-action: pan-y` on `.chart__plot`, and `pointercancel` clears the readout (`PriceChart.tsx:143`, test `:185`).                                                                                                                                                  |
| AC-18 | PASS (manual, confirmed by the user, 2026-12-16)                                            | Code path: the AC-3 test, plus `.chart { overflow-x: clip }`.                                                                                                                                                                                                                    |
| AC-19 | PASS (manual, confirmed by the user, 2026-12-16)                                            | Token contrast was computed in an earlier run and is at least 4.5:1. No token has changed since. Focus ring: the global `:focus-visible` rule with an inset offset.                                                                                                              |
| AC-20 | PASS (manual, confirmed by the user, 2026-12-16)                                            | The band is permanent, and the overlays are absolutely positioned.                                                                                                                                                                                                               |

## Project checks

- Tests: 13 files and 80 tests passed after the long-press fix.
- Lint: none is configured. Per CLAUDE.md, `tsc --noEmit` is the static check.
- Typecheck: `npx tsc --noEmit` exited 0.
- Build: `npx vite build` succeeded after the long-press fix.

## Tasks

- All tasks checked: yes. T-13 (manual checks) was confirmed by the user, 2026-12-16.

## Re-check of previous findings and edge cases

- Prev 1 (minor: a sticky flag broke AC-10 after a scrub or cancel): **fixed**. `lastPress` goes stale after 1000 ms, and `:170` tests this.
- Edge (1), long touch press held more than 1 s: **defect, see finding 1.** On touch, `pointerdown` comes at contact, while the compat `mousedown` (which focuses the element) comes only after `pointerup`, once the gesture is recognised. The window starts at `pointerdown` (`PriceChart.tsx:82`), so a hold of 1 s or more makes `pressed` false at `:148`. `onFocus` then runs `setSelected(s => s ?? last)` after `clear()` has already run on `pointerup`. The last-point readout appears with no finger on the screen and stays until blur.
- Edge (2), mouse click focus: OK. The mouse `mousedown` and focus come right after `pointerdown`, inside the window, even if the button is held for a long time. The hover selection is kept and the last point is not forced. Clicking a chart that already has focus fires no focus event, and the stamp is reset on blur. Harmless.
- Edge (3), pen: OK. Pen compat mouse events are sent at contact time, like the mouse, so focus lands inside the window. Contact scrubbing behaves like touch. Pen hover with no contact does not select (`:94`).
- Edge (4), Tab after a scrub: OK when the Tab comes 1 s or more after the press (test `:170`). A Tab within 1 s of a touch press is not realistic.
- Edge (5), blur reset: OK. `onBlur` sets `lastPress` to null and clears the selection (`:152-155`). `onFocus` also consumes the stamp (`:149`), so it can only affect one focus.
- Other: a screen-reader double-tap (for example TalkBack) sends the press and the focus almost together, so it is treated as a press and no readout is forced. `aria-valuenow` and `aria-valuetext` still fall back to the last point, and the arrow keys work. Acceptable.
- Nit (not blocking): `PRESS_FOCUS_MS` sits between `WIDTH` and `HEIGHT` (`PriceChart.tsx:7`).

## Findings

Finding 1 is **resolved**: `lastPress` is now also stamped on `pointerup` and `pointercancel`. The original report is kept below, as are the edge-case notes above, which describe the code before this fix.

1. **minor (FR-5 / AC-9, long-press edge case; depends on the browser)**: `src/components/PriceChart.tsx:82`, `:97-100`, `:143`, `:148`. The window that marks focus as press-caused starts at `pointerdown`. On touch, the browser sends the compat `mousedown` and its focus after the finger lifts. If the press is held 1000 ms or longer and the browser then synthesizes a mouse press, which is plausible on Chromium with Windows touchscreens, `onFocus` treats the focus as keyboard focus. It selects the last point after `pointerup` has cleared the readout, so a readout stays on screen with no finger down. That breaks "the readout and marker disappear when the finger is lifted". You can reproduce it in jsdom: mock `performance.now` to return 1000, then `pointerDown(touch)`; return 2500, then `pointerUp(touch)`; return 2510, then `act(() => plot.focus())`. The tooltip is present.
   Fix: measure the window from the end of the press as well. Stamp again on release and cancel, for example:
   ```tsx
   const onPointerUp = (e) => {
     lastPress.current = performance.now() // compat focus for a touch follows the release
     if (e.pointerType !== 'mouse') clear()
   }
   // and replace onPointerCancel={clear} with:
   onPointerCancel={() => { lastPress.current = performance.now(); clear() }}
   ```
   Do not stamp in `clear()` itself. It also runs on mouse `pointerleave`, and a stamp there could swallow a fast Tab. Add a test with the jsdom sequence above and expect no tooltip. The existing tests `:158` and `:170` must still pass: in `:170` the Tab comes at 10000, well past the window. Optionally add the long press to the T-13 manual list: with touch emulation, hold about 1.5 s and release, and no readout should remain.

## Scope check

These tracked files changed: `src/App.test.tsx`, `src/components/PriceChart.tsx`, `src/components/PriceChart.test.tsx`, `src/components/StockDetail.tsx`, `src/components/StockDetail.test.tsx`, `src/format.ts`, `src/format.test.ts`, `src/styles.css`. All are in plan.md under "Modified files". Fix loop 2 touched only `PriceChart.tsx` and `PriceChart.test.tsx`, and the deviation is noted in the tasks.md "Fix loop 2" notes. `package.json` and `package-lock.json` are unchanged (`git diff --quiet`), so no dependency was added. The only untracked files are the four SDD artifacts in `specs/001-chart-scrub-readout/`. There are no out-of-scope changes.
