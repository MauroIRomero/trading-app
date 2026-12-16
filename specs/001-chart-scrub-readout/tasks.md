# Tasks: Chart scrub readout

Status: done
Spec: ./spec.md
Plan: ./plan.md

Legend: `[ ]` todo · `[x]` done · `[!]` blocked · `[P]` can run in parallel with other `[P]` tasks in the same group

Each group is one implementer run and must end with `npx tsc --noEmit` and `npx vitest run` both green. No `[P]` markers are used: tasks in a group share files (`PriceChart.tsx`, `PriceChart.test.tsx`, `styles.css`) or build on each other.

## Group A — Pure helpers (format + index mapping)
- [x] **T-01** Add `formatPointTime(time, period)` to `src/format.ts` with tests
  - Files: `src/format.ts`, `src/format.test.ts`
  - Covers: FR-4, NFR-5, AC-7
  - Details: module-level `Record<Period, Intl.DateTimeFormat>` (en-US, local tz) using the option sets in plan "Data & contracts"; normalize U+202F/U+2009 to a regular space. Reuse nothing else; existing helpers stay unchanged.
  - Done when: `format.test.ts` asserts `2:30 PM`, `Mon 2:30 PM`, `Dec 7`, `Dec 7, 2026`, `Dec 2026` for `new Date(2026, 11, 7, 14, 30).getTime()` under 1D/1W/1M/1Y/5Y; `npx vitest run src/format.test.ts` and `npx tsc --noEmit` pass.
- [x] **T-02** Export pure helper `nearestIndex(clientX, left, width, count)` from `PriceChart.tsx` with unit tests
  - Files: `src/components/PriceChart.tsx`, `src/components/PriceChart.test.tsx`
  - Covers: FR-1, AC-2
  - Details: clamp ratio to [0,1], `Math.round(ratio * (count-1))`; guard `count <= 1` and `width <= 0` (return 0). No component behaviour change yet.
  - Done when: unit tests cover exact hits, midpoint rounding (just left/right of a midpoint pick the nearer index), clamping left of 0 and right of width, and `count` 2; existing PriceChart tests still pass; `npx tsc --noEmit` passes.

## Group B — PriceChart behaviour (selection, pointer, keyboard, a11y)
Note: the slider role change breaks the `img` queries in `StockDetail.test.tsx` and `App.test.tsx`, and a required `period` prop breaks `StockDetail.tsx` type-check. These small fixes therefore live in this group (T-04) so it ends green, instead of in Group C.
- [x] **T-03** Add `period` prop and the `.chart__plot` slider wrapper to `PriceChart`
  - Files: `src/components/PriceChart.tsx`, `src/components/PriceChart.test.tsx`
  - Covers: FR-6, FR-7, FR-8 (structure), AC-8 (caption still rendered)
  - Details: `Props { points, period }`; wrap the `<svg>` in `<div class="chart__plot" role="slider" tabIndex={0} aria-label="Price history chart" aria-valuemin=0 aria-valuemax=n-1 aria-valuenow=n-1>`; SVG gets `aria-hidden="true"`; `<figcaption>` untouched. Update existing tests to pass `period` and query `slider` instead of `img`.
  - Done when: existing PriceChart tests pass with the `slider` query and a `period` prop; `.chart__plot` exposes name "Price history chart", `tabindex=0`; figcaption still shows Low/High.
- [x] **T-04** Pass `period` from `StockDetail` and update `img` → `slider` queries elsewhere
  - Files: `src/components/StockDetail.tsx`, `src/components/StockDetail.test.tsx`, `src/App.test.tsx`
  - Covers: FR-4 (wiring), plan "Modified files" for these three files
  - Details: `<PriceChart points={...} period={period} />`; `StockDetail.test.tsx` and `App.test.tsx` (line ~33) `findByRole('img')` → `findByRole('slider')`. No other changes.
  - Done when: `npx tsc --noEmit` and `npx vitest run` are fully green.
- [x] **T-05** Render selected-point readout (marker, guide, tooltip) from `selected` state
  - Files: `src/components/PriceChart.tsx`, `src/components/PriceChart.test.tsx`
  - Covers: FR-3, FR-4, FR-8, NFR-5, AC-4, AC-5, AC-6, AC-7 (wiring), AC-14 (component part)
  - Details: add `selected: number | null` state; when non-null render `.chart__guide`, `.chart__dot` (percentage positions `i/(n-1)*100`, `yOf/HEIGHT*100`) and `.chart__tooltip` (`aria-hidden`; line 1 price + time via `formatPointTime` in `.muted`; line 2 signed change + percent with `change change--{direction}`, using `changeBetween`, `directionOf`, `formatSignedPrice`, `formatPercent`). Tooltip style `left: x%` and `transform: translateX(-x%)`. Set `aria-valuenow = selected ?? n-1` and `aria-valuetext` in words ("$105.00, <time>, up $5.00 (5.00%) since start of period"; "down"/"unchanged"). When `selected` is null none of dot/guide/tooltip render. Tests drive selection via keyboard (`userEvent.tab()`, arrows) as the interim trigger, or via pointer events if T-06 is done first.
  - Done when: tests with points `[100, 105, 97.5, 100]` assert `$105.00` + `+$5.00` + `+5.00%` + `change--up` (AC-4); `−$2.50` + `−2.50%` + `change--down` (AC-5); `$0.00` + `0.00%` + `change--flat` with no sign (AC-6); tooltip uses the period's time format (AC-7 wiring); tooltip style is `left: 0%` / `translateX(-0%)` at the first point and `100%` / `-100%` at the last (AC-14 component part); `aria-valuetext` contains `up $5.00` and `5.00%`; no dot/guide/tooltip with no selection.
- [x] **T-06** Add pointer handling (mouse hover, touch/pen scrub, leave/up/cancel)
  - Files: `src/components/PriceChart.tsx`, `src/components/PriceChart.test.tsx`
  - Covers: FR-1, FR-2, FR-5, FR-11 (code path), NFR-2, AC-1, AC-2, AC-3, AC-8, AC-9, AC-17 (code path), AC-18 (code path)
  - Details: handlers on `.chart__plot`; `activePointer` ref; mouse `pointermove` always selects; touch/pen select on `pointerdown` and on `pointermove` only while down; `setPointerCapture` inside try/catch; `pointerup`, `pointercancel`, `pointerleave` clear selection and the active pointer. Use `nearestIndex` with `currentTarget.getBoundingClientRect()` per event.
  - Done when: tests (geometry stubbed via `vi.spyOn(plot, 'getBoundingClientRect')`, events via `fireEvent.pointer*`) pass for: "mouse move over a point shows marker and its price" (AC-1); "mouse between two points selects the nearer one" (AC-2); "touch press and drag right advances the selection" (AC-3); "mouse leave hides readout and marker; Low/High caption still shown" (AC-8); "touch up hides readout", "touch cancel hides readout", "touch move without a down does nothing" (AC-9, AC-17 code path); `npx tsc --noEmit` and `npx vitest run` pass.
- [x] **T-07** Add keyboard, focus and screen-reader support
  - Files: `src/components/PriceChart.tsx`, `src/components/PriceChart.test.tsx`
  - Covers: FR-6, FR-7, NFR-1 (words not colour only), AC-10, AC-11, AC-12, AC-13
  - Details: `onFocus` → `setSelected(s => s ?? n-1)`; `onBlur` clears; `onKeyDown`: Left/Right step and clamp, Home/End jump, Escape clears, `preventDefault` for every handled key; visually hidden hint element (`class="visually-hidden"`) with the hint text from the plan, referenced by `aria-describedby`.
  - Done when: tests pass for "focus with no selection selects the last point" (AC-10); "Left/Right step one point and stop at the ends" (AC-11); "Home/End jump to first/last; Escape clears; blur clears" (AC-12); "aria-valuetext describes price, time and change in words" and `aria-describedby` resolves to the hint text (AC-13 automated part).
- [x] **T-08** Clear selection on data change and keep it stable across unrelated re-renders
  - Files: `src/components/PriceChart.tsx`, `src/components/PriceChart.test.tsx`
  - Covers: FR-9, FR-10, AC-15 (component part), AC-16 (component part)
  - Details: "adjust state while rendering" pattern: store previous `{points, period}` in state; when the `points` reference or `period` changes, reset `selected` to `null` during render (no effect).
  - Done when: tests pass for "rerender with new points clears selection", "rerender with new period clears selection", and "rerender with same points keeps selection"; `npx tsc --noEmit` and `npx vitest run` pass.

## Group C — Styling and StockDetail integration
- [x] **T-09** Add chart layout and overlay styles to `src/styles.css`
  - Files: `src/styles.css`
  - Covers: FR-8, FR-11, NFR-4, AC-14 (manual), AC-17, AC-18, AC-20
  - Details: define `--chart-band` (~3.25rem) in the theme variables; `.chart__plot` (`position: relative`, `touch-action: pan-y`, `padding-top: var(--chart-band)`, `user-select: none`, `-webkit-tap-highlight-color: transparent`); absolutely positioned `.chart__guide` (from band bottom edge to plot bottom), `.chart__dot` (~10px, `translate(-50%, -50%)`), `.chart__tooltip` (`pointer-events: none`, `white-space: nowrap`, `max-width: calc(100% - 1rem)`); `.visually-hidden`. In the `min-width: 640px` block, make the band replace the existing 1rem `.chart` top padding rather than add to it. SVG keeps 220px / 300px. No transitions.
  - Done when: `rg "touch-action: pan-y" src/styles.css` finds the rule on `.chart__plot`; `.chart__plot`, `.chart__guide`, `.chart__dot`, `.chart__tooltip`, `.visually-hidden` and `--chart-band` are all defined; `npx tsc --noEmit` and `npx vitest run` pass (CSS has no automated test; behaviour is verified in T-13).
- [x] **T-10** Add theme, focus-ring and reduced-motion styling for the readout
  - Files: `src/styles.css`
  - Covers: NFR-1, NFR-3, AC-19 (manual)
  - Details: tooltip uses `background: var(--sheet)`, `color: var(--ink)`, border `var(--line)`, plus `--tooltip-bg`/shadow only if needed, defined in both the light and `[data-theme='dark']` blocks; dot is a ring in `--sheet` with fill in the line colour (`chart--up/down`) so it is visible in both themes; time text in `.muted`/`--ink-soft`; confirm `.chart__plot:focus-visible` shows the global accent outline (add a rule only if the global one does not apply or clips). Any transition, if added, must go inside the existing `prefers-reduced-motion: no-preference` block (default: none).
  - Done when: both theme blocks define every new variable used; a grep shows no `transition`/`animation` on the new classes outside the `no-preference` block; `npx tsc --noEmit` and `npx vitest run` pass. Contrast and focus ring are confirmed manually in T-13.
- [x] **T-11** Add `StockDetail` integration tests for period switch and live ticks
  - Files: `src/components/StockDetail.test.tsx`
  - Covers: FR-9, FR-10, AC-15, AC-16
  - Details: use the existing `vi.spyOn(api, 'fetchHistory')` pattern; select a point (focus the slider), switch period, then `rerender` with a new `stock.price`.
  - Done when: tests pass for "switching period clears the selection" (no `.chart__tooltip` while "Loading chart…", none after the new chart renders, until the user interacts again) and "live tick keeps the selected readout" (`aria-valuenow` and tooltip text unchanged after `rerender` with a new `stock.price`).

## Group D — Final verification
- [x] **T-12** Run the full automated check and build
  - Files: none (no source edits expected; fix only what the checks reveal, and log it in Notes)
  - Covers: all FR/NFR (regression), Definition of done
  - Done when: `npx tsc --noEmit`, `npx vitest run` and `npx vite build` all exit 0. Every automated AC maps to a passing test: AC-1..AC-13 (PriceChart/format tests), AC-15, AC-16 (PriceChart + StockDetail tests). Changed files are limited to those in the plan's Changes section (any extra is justified in Notes).
- [x] **T-13** Record the manual-check list results (`npm run dev`, Chrome DevTools device mode at 320 px with touch emulation, plus a real phone if available)
  - Files: none (results go in Notes, to be used by the verifier)
  - Covers: AC-14, AC-17, AC-18, AC-19, AC-20 (and AC-13 screen-reader spot check)
  - Done when: each item below is recorded in Notes as pass/fail with a short observation.
    - AC-14: at a 320 px viewport, select the first point and then the last point. The tooltip is fully visible in both cases and does not overlap the price header. Also check the 1Y period (widest text).
    - AC-17: with touch emulation, swipe mostly vertically starting on the chart. The page scrolls and no readout remains (a brief flash at touch start is accepted per plan Decisions).
    - AC-18: drag mostly horizontally on the chart. The readout follows the finger and the page does not scroll sideways.
    - AC-19: in light and dark themes, check tooltip text contrast >= 4.5:1 (price `--ink`, time `--ink-soft`, change `--gain`/`--loss` on `--sheet`) with the DevTools contrast picker. The focused chart shows a visible focus outline. The marker is visible in both themes.
    - AC-20: toggle the readout on and off (hover and keyboard focus). The price header, chart and period buttons do not move.
    - AC-13 (spot check, optional): NVDA or VoiceOver announces price, time and change on each arrow key.

## Notes
<Implementer appends deviations, decisions and blockers here, with task IDs.>

Planner notes:
- Deviation from the suggested grouping: the `StockDetail.tsx` `period` pass-through and the `img` → `slider` query fixes (`StockDetail.test.tsx`, `App.test.tsx`) are in Group B (T-04), not Group C. Reason: Group B changes the role and makes `period` required, so it cannot end green without them.
- The interim trigger for tests in T-05 may be keyboard or pointer, depending on implementation order. If T-06 is done first, use pointer events.
- Coverage check: every file in the plan's Changes section has a task (`format.ts`/`format.test.ts` T-01; `PriceChart.tsx`/`.test.tsx` T-02, T-03, T-05..T-08; `StockDetail.tsx` T-04; `StockDetail.test.tsx` T-04, T-11; `App.test.tsx` T-04; `styles.css` T-09, T-10). Every AC-1..AC-20 is covered. No gaps.

Implementer notes (Group B):
- T-06: `pointerup` clears the selection only for touch/pen. A mouse button release (click) keeps the hover readout, because the mouse is still over the chart; `pointerleave` and `pointercancel` clear for all pointer types. Plan said `pointerup` clears for all.
- T-05/T-06: the dot's inline `top` is `yOf/HEIGHT*100 %` of the plot's padding box. With `padding-top: var(--chart-band)` on `.chart__plot`, Group C must account for the band (e.g. put the dot/guide in a box that starts below the band, or use calc with the band), otherwise the dot will sit too high.
- T-05: `aria-valuetext`/`aria-valuenow` are always populated (fall back to the last point when nothing is selected); dot/guide/tooltip render only when selected.
- T-06: React's `jsdom` normalizes `translateX(-0%)` to `translateX(0%)`; the test accepts either.

Implementer notes (Group C):
- T-09: deviation from plan. The band is `margin-top: var(--chart-band)` on `.chart__plot` (not `padding-top`), so the plot box equals the SVG box and the inline `top: y%` on the dot and a full-height guide (`top:0; bottom:0`) line up with the line. This fixes the Group B hand-off problem in CSS only, with no markup change. The tooltip sits in the margin (`bottom: 100%`). `.chart` got `display: flow-root` to stop the margin collapsing. `--chart-band` is 3.5rem (plan said ~3.25rem) so a two-line tooltip fits. The >=640px `.chart` top padding was removed (the band replaces it).
- T-09: the SVG height is now `var(--chart-h)` set on `.chart` (220px, 300px at >=640px). `.chart-placeholder` keeps its own height and has no band, so the chart area shifts down by the band when loading finishes (not covered by an AC; revisit in T-13 if it looks bad).
- T-10: `--tooltip-shadow` is defined in both theme blocks. Dot is the line colour with a `--sheet` ring. No transitions or animations were added. The global `:focus-visible` outline applies; `.chart__plot:focus-visible` only sets `outline-offset: -2px` so the ring is not clipped at the screen edge on the full-bleed mobile chart.
- T-12: `npx tsc --noEmit` exit 0; `npx vitest run` twice, 13 files / 76 tests passed both times (no "Invalid Chai property" flake seen); `npx vite build` OK. Changed files match the plan (format, PriceChart, StockDetail, three test files, styles.css); `package.json` unchanged, no new dependency.

Implementer notes (Group D) - T-13 was left for a human; it is now confirmed by the user, 2026-12-16:
Static checks only (not a substitute for the manual checks): every variable the new rules use (`--sheet`, `--ink`, `--ink-soft`, `--line`, `--gain`, `--loss`, `--accent`, `--tooltip-shadow`) is defined in both `:root` and `:root[data-theme='dark']`; `--chart-band` is theme-independent and only in `:root`, which is fine. No transition/animation on new classes. Global `:focus-visible` outline exists (line 48). Tooltip sits inside `.chart`'s flow-root margin box, so the >=640px `overflow: hidden` should not clip it. Code review of `PriceChart.tsx` found no defects; no production code changed.

Manual checklist (ticked items confirmed by the user, 2026-12-16). Setup: `npm run dev`, open http://localhost:5173, open a stock detail. Chrome DevTools (F12) > device toolbar (Ctrl+Shift+M), Responsive, width 320, enable touch emulation (choose a mobile device or set device type Mobile). Repeat in light and dark theme (theme toggle).
- [x] AC-14: at 320px, hover/touch the first point, then the last point, also on the 1Y period. Look for: tooltip fully inside the viewport in both cases and not overlapping the price header.
- [x] AC-17: with touch emulation, swipe mostly vertically starting on the chart. Look for: page scrolls, no readout remains afterwards (brief flash at touch start accepted).
- [x] AC-18: drag mostly horizontally on the chart. Look for: readout follows the finger and the page does not scroll sideways.
- [x] AC-19: in light and dark themes, with the DevTools contrast picker check the tooltip price (`--ink`), time (`--ink-soft`), change (`--gain`/`--loss`) against `--sheet` is >= 4.5:1; Tab to the chart and confirm a visible focus outline; confirm the dot is visible in both themes.
- [x] AC-20: toggle the readout on and off by hover and by keyboard focus (Tab in/out). Look for: price header, chart and period buttons do not move.
- [ ] AC-13 (optional): with NVDA or VoiceOver, arrow keys on the chart announce price, time and change.
- Also look at (not an AC): the chart area shifts down by the band when loading finishes (see T-09 note).

Fix loop 1 (verification findings):
- FR-5/AC-9 (major): `PriceChart.tsx` got a `pointerFocus` ref, set at the top of `onPointerDown` for every pointer type; `onFocus` skips the auto-select of the last point (and clears the ref) when set; `onBlur` also clears it. Keyboard focus (no preceding press) still selects the last point. Test added in `PriceChart.test.tsx` (touch down/up, focus => no tooltip; blur + focus => last point).
- FR-11/AC-18 (minor): `.chart` got `overflow-x: clip` (clip on one axis does not force the other, so the tooltip above the plot is not clipped vertically).
- Placeholder jump (info): `.chart-placeholder` has `margin-top: var(--chart-band)` on mobile and `height: calc(300px + var(--chart-band))` at >=640px (the desktop chart paints its band on the sheet, so the band is part of the height there). This supersedes the T-09 note about the shift.

- T-11: the slider is focused with `act(() => slider.focus())`, because `userEvent.tab()` lands on the Back button first. The period-switch test uses a deferred second `fetchHistory` promise to observe the "Loading chart…" state.

Fix loop 2 (verification finding 1, AC-10/FR-6, minor):
- The sticky `pointerFocus` boolean is replaced by `lastPress` (timestamp from `performance.now()` set in `onPointerDown`, cleared on focus/blur). `onFocus` treats focus as press-originated only if it arrives within `PRESS_FOCUS_MS` (1000ms) of the pointerdown, so a touch scrub or pointercancel with no compat focus no longer swallows a later keyboard Tab.
- Option used: time window, not `:focus-visible`. In jsdom `matches(':focus-visible')` is true for programmatic focus (and for tab), so the compat-focus-after-tap test could not distinguish the cases.
- Test added: touch down/move/up with no focus, time advanced via `vi.spyOn(performance, 'now')`, then `userEvent.tab()` => tooltip, `aria-valuenow` = last point.

- **Fix after final verification (long press, FR-5/AC-9):** `lastPress` is now also stamped on `pointerup` and `pointercancel`, so the 1s window is measured from the release. Test added in `PriceChart.test.tsx`. Fix on mobile confirmed by the user, 2026-12-16. `verification.md` updated to PASS without re-running sdd-verifier.
