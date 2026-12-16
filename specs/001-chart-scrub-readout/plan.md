# Plan: Chart scrub readout

Status: done
Spec: ./spec.md

## Approach
All of the behaviour stays inside `PriceChart`, which gets local UI state for the
selected point, `selected: number | null`. This follows the repo's pattern: hooks
in `App`/`StockDetail` own data, and leaf components own transient UI state.
`StockDetail` keeps owning the history fetch. Its only change is passing the
active `period` down, because the readout's time format depends on it (FR-4).
Formatting goes into `src/format.ts` next to the existing price/change helpers
and reuses `changeBetween`, `directionOf`, `formatSignedPrice` and `formatPercent`
unchanged, so it matches the header (NFR-5). No new dependencies.

**Structure.** The `<figure class="chart">` gains a focusable plot wrapper
`<div class="chart__plot">` around the existing `<svg>`. The wrapper takes every
pointer and keyboard event and is the positioning context for three absolutely
positioned HTML overlays: a vertical guide (`.chart__guide`), a round dot
(`.chart__dot`) and the tooltip (`.chart__tooltip`). Overlays are positioned in
percentages derived from the same geometry the SVG uses: `x% = i / (n−1) · 100`,
`y% = yOf(price) / HEIGHT · 100`. Because the SVG uses `preserveAspectRatio="none"`
with a 100-unit viewBox width, viewBox units map linearly to CSS percentages of
the plot box. Using HTML for the dot avoids the ellipse distortion that an SVG
`<circle>` would get from non-uniform scaling. The `<figcaption>` (Low/High)
is untouched and always rendered (FR-8, AC-8).

**Pointer input (FR-1, FR-2, FR-5, FR-11).** Pointer Events handle mouse, touch
and pen in one code path:
- `pointermove`: for `pointerType === 'mouse'`, always select. For touch/pen,
  select only while a contact is down, tracked in a ref (`activePointer`).
- `pointerdown` (touch/pen): select immediately, so a tap shows the readout while
  the finger is down. Then call `setPointerCapture(pointerId)` inside a try/catch,
  so the drag keeps following the finger if it drifts vertically off the plot.
  The try/catch is there because browsers can throw `InvalidStateError` and
  jsdom throws for non-mouse ids. Touch already has implicit capture, so this is
  belt-and-braces.
- `pointerup`, `pointercancel` and `pointerleave`: clear the selection and the
  active pointer.
- CSS `touch-action: pan-y` on `.chart__plot`. The browser keeps vertical panning,
  and when it starts a scroll it sends `pointercancel`, which clears the selection
  (AC-17). Horizontal drags are not panned, so they reach us as `pointermove` and
  the page does not scroll sideways (AC-18).
- Pointer x maps to an index with a pure helper,
  `nearestIndex(clientX, rect.left, rect.width, n)`: clamp the ratio to [0, 1],
  then `Math.round(ratio · (n−1))`. The rect comes from
  `currentTarget.getBoundingClientRect()` on each event (at most 60 points, O(1)
  work, React bails out when the index is unchanged, NFR-2). Snapping to the
  nearest point is the accepted decision. There is no interpolation.

**Keyboard and assistive tech (FR-6, FR-7).** The plot wrapper is
`role="slider"`, `tabIndex={0}`, `aria-label="Price history chart"` (the existing
accessible name is kept), `aria-describedby` pointing to a visually hidden hint
("Hover, drag, or use the arrow keys to read past prices. Home and End jump to the
start and end."), `aria-valuemin={0}`, `aria-valuemax={n−1}`,
`aria-valuenow={selected ?? n−1}` and `aria-valuetext` = the readout in words, for
example "$105.00, Dec 7, 2026, up $5.00 (5.00%) since start of period". The words
are "up", "down" and "unchanged", so gain/loss is never conveyed by colour or
glyph alone (NFR-1). The slider pattern matches the required keys exactly
(Left/Right/Home/End). Screen readers announce `aria-valuetext` changes on a
focused slider natively, which covers AC-13 without a separate live region (see
alternatives). `onFocus` uses `setSelected(s => s ?? n−1)`, so the latest point
is selected (AC-10) without overriding a pointer selection that happened in the
same gesture. `onBlur` and `Escape` clear. Left/Right clamp at the ends and call
`preventDefault` for every handled key, so the page does not scroll. Focus ring
comes from the global `:focus-visible` rule (outline in `--accent`), so it does
not show on mouse or touch.
The SVG becomes `aria-hidden="true"` (slider children are presentational anyway)
and the tooltip is `aria-hidden="true"`, so its content is not announced twice.

**Tooltip placement (FR-8, NFR-4).** The tooltip lives in a fixed reserved
band at the top of `.chart__plot`: `padding-top: var(--chart-band)`, about
3.25rem, enough for two lines of 0.8125rem text plus padding. The SVG and overlays
sit below the band. The band is always present, so showing or hiding the tooltip
never shifts layout (AC-20). The tooltip never overlaps the line, the marker, or a
finger resting on the marker, so the finger is always below it (FR-8 touch
clause). It also stays inside the chart box and cannot reach the price header
(AC-14). Horizontally it is anchored to the marker with
`left: x%; transform: translateX(-x%)`. At the first point its left edge is at
the plot's left edge, at the last point its right edge is at the right edge, and
between those it slides proportionally, always containing the marker's x. That
clamp needs no width measurement and so works in jsdom. It is valid as long as the
tooltip is no wider than the plot. With two short lines (about 150 px for the
widest 1Y content), that holds at 320 px, and `max-width: calc(100% - 1rem)`
enforces it. The guide line runs from the band's bottom edge to the plot bottom
under the tooltip, which visually ties the tooltip to the marker.
Tooltip content: line 1 is the **price** and the time in `.muted`; line 2 is the
change `"+$5.00 (+5.00%)"` with `change change--{direction}` classes (existing
colours, sign always present for non-flat).

**Clearing on data change (FR-9, FR-10).** `StockDetail` already unmounts
`PriceChart` while loading or on error, which discards the selection and shows no
readout over the placeholder. As a defensive layer for any caller, and for the
single render where `period` has changed but the effect hasn't set `loading` yet,
`PriceChart` resets `selected` to `null` when the `points` reference or `period`
changes. It uses React's "adjust state while rendering" pattern (store the
previous `points`/`period` in state and compare), not an effect, so stale readouts
are never painted. Live ticks change only `stock`. The `points` array identity and
`period` are unchanged, so the selection and its readout are untouched (FR-10).
The header keeps showing `stock.price` (accepted decision).

**Motion (NFR-3).** The marker and tooltip jump to positions with no
transitions, so reduced motion is respected by construction. If a transition is
added later, it must go inside the existing
`@media (prefers-reduced-motion: no-preference)` block.

## Existing code this builds on
- `src/components/PriceChart.tsx`: geometry (`WIDTH`, `HEIGHT`, `yOf`, x spacing), `chart--up/down` classes, figcaption.
- `src/components/StockDetail.tsx`: owns `period`/`points`; conditional render that already unmounts the chart on loading/error.
- `src/format.ts`: `Intl.NumberFormat('en-US')` module-level formatter pattern; `changeBetween`, `directionOf`, `formatSignedPrice`, `formatPercent` reused for the readout.
- `src/components/StarButton.tsx`: model for accessible-name-first components (`aria-label` built from data).
- `src/styles.css`: theme variables (light + `[data-theme='dark']`), `.change--*` colours, global `:focus-visible`, reduced-motion media block, `.chart` mobile bleed and the `min-width: 640px` overrides.
- `src/components/PriceChart.test.tsx`, `StockDetail.test.tsx`: RTL + `userEvent` + `vi.spyOn(api, 'fetchHistory')` patterns.

## Changes
### New files
- None. All new tests go in the existing colocated test files.

### Modified files
- `src/format.ts`: add `formatPointTime(time, period)` (per-period `Intl.DateTimeFormat('en-US')`, local time zone, normalizes U+202F/U+2009 to a regular space so output is stable across ICU versions).
- `src/format.test.ts`: tests for `formatPointTime` (AC-7).
- `src/components/PriceChart.tsx`: new `period` prop; `selected` state with reset on data change; `.chart__plot` slider wrapper with pointer/keyboard/focus handlers; HTML guide/dot/tooltip overlays; visually hidden hint; exported pure helper `nearestIndex`.
- `src/components/PriceChart.test.tsx`: update existing role query (`img` → `slider`), pass `period`, add interaction tests (see mapping).
- `src/components/StockDetail.tsx`: pass `period={period}` to `<PriceChart>`. No other changes.
- `src/components/StockDetail.test.tsx`: update role queries (`img` → `slider`); add period-switch clearing and live-tick stability tests.
- `src/App.test.tsx`: line 33 `findByRole('img')` → `findByRole('slider')` (needed because the SVG is no longer exposed as `img`).
- `src/styles.css`: add `--chart-band` (and, if needed, `--tooltip-bg`/shadow) to both theme blocks; `.chart__plot` (relative, `touch-action: pan-y`, `padding-top: var(--chart-band)`, `user-select: none`, `-webkit-tap-highlight-color: transparent`), `.chart__guide`, `.chart__dot` (ring in `--sheet` + fill in line colour, sized ~10px, `translate(-50%, -50%)`), `.chart__tooltip` (`background: var(--sheet)`, `color: var(--ink)`, border `var(--line)`, `white-space: nowrap`, `max-width`, `pointer-events: none`), `.visually-hidden`; adjust the `min-width: 640px` `.chart { padding-top }` so the band replaces the existing 1rem top padding, not adding to it. Remove the `.chart svg` height rules from the wrapper context only if needed. The SVG keeps 220px / 300px.

## Data & contracts
```ts
// src/format.ts
export function formatPointTime(time: number, period: Period): string
// '1D' → '2:30 PM' | '1W' → 'Mon 2:30 PM' | '1M' → 'Dec 7'
// '1Y' → 'Dec 7, 2026' | '5Y' → 'Dec 2026'   (local tz, en-US)
// Intl options: 1D {hour:'numeric',minute:'2-digit'}; 1W {weekday:'short',hour:'numeric',minute:'2-digit'};
// 1M {month:'short',day:'numeric'}; 1Y {month:'short',day:'numeric',year:'numeric'}; 5Y {month:'short',year:'numeric'}
// Formatters created once at module level as Record<Period, Intl.DateTimeFormat>.

// src/components/PriceChart.tsx
interface Props {
  points: HistoryPoint[]
  period: Period
}
export function PriceChart({ points, period }: Props): JSX.Element | null

/** Index of the point whose x is nearest to clientX; points are evenly spaced across [left, left+width]. */
export function nearestIndex(clientX: number, left: number, width: number, count: number): number

// Internal state
const [selected, setSelected] = useState<number | null>(null)
const [prev, setPrev] = useState({ points, period })   // reset-on-change pattern
const activePointer = useRef<number | null>(null)       // touch/pen contact currently down

// Internal (not exported) readout derivation
// { price: string, time: string, change: string, direction: Direction, spoken: string }
```

DOM contract (used by tests):
- `.chart__plot[role=slider][aria-label="Price history chart"][tabindex=0]` with `aria-valuenow`, `aria-valuetext`, `aria-describedby`.
- When `selected !== null`: `.chart__dot`, `.chart__guide`, and `.chart__tooltip` (contains price text, time text, and an element with `change change--up|down|flat`). When `null`, none of these render.
- `figcaption` with `Low …`/`High …` always rendered.

No server, API or `types.ts` changes.

## Testing strategy
- Unit (`src/format.test.ts`): `formatPointTime` for all five periods with `new Date(2026, 11, 7, 14, 30).getTime()` (local constructor, so independent of the test machine's TZ). `nearestIndex` (in `PriceChart.test.tsx`): exact hits, midpoints rounding, clamping left of 0 / right of width, `count` 2.
- Component (`src/components/PriceChart.test.tsx`): render with known points (e.g. `[100, 105, 97.5, 100]`, times built with the local `Date` constructor). Stub the geometry with `vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue({ left: 0, width: 300, top: 0, height: 220, … } as DOMRect)`, because jsdom returns zeros. Drive pointers with `fireEvent.pointerMove/pointerDown/pointerUp/pointerCancel/pointerLeave(plot, { clientX, pointerId, pointerType })` (jsdom 31 implements `PointerEvent`, so `pointerType` and `clientX` are honoured). Touch tests use a non-mouse `pointerId`. The component's try/catch around `setPointerCapture` keeps jsdom's NotFoundError from failing tests. Keyboard tests use `userEvent.tab()` / `userEvent.keyboard('{ArrowLeft}')` etc. Assert on `aria-valuenow`, `aria-valuetext`, tooltip text, `.chart__dot` presence, and `change--*` classes.
- Integration (`src/components/StockDetail.test.tsx`): select a point, switch period, and check that there is no tooltip while loading and none after the new chart appears. `rerender` with a new `stock.price` and check that the tooltip and `aria-valuenow` are unchanged.
- Manual (real browser via `npm run dev`, Chrome DevTools device mode at 320 px plus a real phone if available): vertical swipe scrolls, horizontal drag scrubs, tooltip clamping at first/last points, contrast in both themes, focus ring, no layout shift.
- Mapping:
  - AC-1: PriceChart "mouse move over a point shows marker and its price"
  - AC-2: PriceChart `nearestIndex` unit tests + "mouse between two points selects the nearer one" (clientX just left/right of a midpoint)
  - AC-3: PriceChart "touch press and drag right advances the selection" (pointerDown at x=0, pointerMove to increasing x, assert valuenow/tooltip each step)
  - AC-4: PriceChart "gain readout": `$105.00`, `+$5.00`, `+5.00%`, `change--up`
  - AC-5: PriceChart "loss readout": `−$2.50`, `−2.50%`, `change--down`
  - AC-6: PriceChart "flat readout": `$0.00`, `0.00%`, `change--flat`, no sign
  - AC-7: format.test `formatPointTime` per period. PriceChart "tooltip uses the period's time format" (one period, wiring check)
  - AC-8: PriceChart "mouse leave hides readout and marker; Low/High caption still shown"
  - AC-9: PriceChart "touch up hides readout" + "touch cancel hides readout"; "touch move without a down does nothing"
  - AC-10: PriceChart "focus with no selection selects the last point" (`userEvent.tab()`)
  - AC-11: PriceChart "Left/Right step one point and stop at the ends"
  - AC-12: PriceChart "Home/End jump to first/last; Escape clears; blur clears"
  - AC-13: PriceChart "aria-valuetext describes price, time and change in words" (e.g. contains `up $5.00`, `5.00%`). Manual: NVDA/VoiceOver announce on arrow keys.
  - AC-14: Manual at 320 px (first and last point fully visible, not over the header). Component test asserts the tooltip style is `left: 0%`/`translateX(-0%)` at the first point and `100%`/`-100%` at the last.
  - AC-15: StockDetail "switching period clears the selection" (no `.chart__tooltip` while "Loading chart…", none after the new chart renders). PriceChart "rerender with new points clears selection".
  - AC-16: StockDetail "live tick keeps the selected readout" (rerender with new `stock.price`) + PriceChart "rerender with same points keeps selection"
  - AC-17: Manual on a touch device / DevTools touch emulation. Component test "pointercancel clears" covers the code path the browser triggers when it takes over for scrolling. Static check that `.chart__plot` has `touch-action: pan-y` in CSS (manual review).
  - AC-18: Manual on a touch device. Component coverage via AC-3 test.
  - AC-19: Manual contrast check (DevTools contrast picker) of tooltip text (`--ink`/`--ink-soft`/`--gain`/`--loss` on `--sheet`) in both themes, and the focus outline.
  - AC-20: Manual: toggle readout on/off and confirm header, chart and period buttons don't move (band is permanent, overlays are absolute).

## Risks & alternatives considered
- Reserved tooltip band adds about 52 px of empty space above the line at rest. This is a visible change to the resting chart. Mitigation: it replaces the existing 1rem top padding on desktop. It is also the only placement that satisfies "never covers header" and "finger on marker doesn't hide it" for every marker height without measurement. Raised as an open question.
- `--ink-soft` on `--sheet` for the time text: light `#556675` on `#fff` is about 5.9:1. Dark `#93a5b3` on `#152531` is about 6.5:1. `--gain`/`--loss` are already used for text on these surfaces. Verify manually (AC-19).
- Touch flash on vertical swipe: the readout appears on `pointerdown` (required for tap), then disappears when the browser sends `pointercancel` as the scroll starts. That can be a brief flash at the start of a vertical swipe (AC-17 says "no readout appears"). Mitigation: none by default, to keep tap behaviour. Raised as an open question.
- ICU time separator: some ICU versions emit U+202F before AM/PM. Normalizing in `formatPointTime` keeps tests and spec examples stable. Node 24 currently emits a plain space, verified.
- Mouse click focuses the slider (`tabIndex=0`). `onFocus` uses a functional update that keeps an existing pointer selection, and `:focus-visible` avoids showing a ring on click.
- Slider role changes the accessible role from `img` to `slider`. Three existing test queries must be updated (`PriceChart.test.tsx`, `StockDetail.test.tsx`, `App.test.tsx`). The accessible name is unchanged.
- Alternative, separate `aria-live="polite"` region for announcements: rejected as the primary mechanism, because focused-slider `aria-valuetext` changes are already announced, and a live region would double-announce on desktop readers. Revisit if manual SR testing (AC-13) shows a reader that stays silent.
- Alternative, `role="application"` or `role="img"` plus a hidden list of points: rejected. `application` is discouraged and suppresses browse mode, and a list does not give arrow/Home/End semantics.
- Alternative, SVG `<circle>` marker: rejected, because `preserveAspectRatio="none"` stretches it into an ellipse. Switching to uniform scaling would change the chart's look.
- Alternative, JS-measured tooltip clamping (`useLayoutEffect` + `offsetWidth`): rejected. It needs layout reads on every move, is untestable in jsdom without heavy mocking, and the `translateX(-x%)` trick gives the same guarantee.
- Alternative, tooltip floating above or below the marker by vertical position: rejected. Near the top it would overflow toward the header, and below the marker it is hidden by the finger on touch.
- Alternative, `key={period}` on `<PriceChart>` in StockDetail instead of in-component reset: rejected as the sole mechanism, because it relies on every caller remembering it. The in-component reset is self-contained.
- Alternative, a charting library (e.g. Recharts): rejected. It is a new dependency for about 60 points and would replace the hand-tuned SVG.

## Decisions
Answered by the user:
- Reserve the tooltip band (~3.25rem) above the line; resting chart is slightly taller.
- Touch readout shows on pointerdown; a brief flash on vertical swipes is accepted (AC-17 is satisfied once the browser cancels the pointer).
- Screen-reader announcements are keyboard-only via the slider's aria-valuetext; no extra live region.
