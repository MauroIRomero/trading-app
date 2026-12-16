# Spec: Chart scrub readout

Status: done
Feature: 001-chart-scrub-readout
Created: 2026-12-15

## Summary
Today the price chart on the stock detail view is static: users see the line, the Low/High caption and the dashed starting-price line, but cannot find out what the price was at a given moment. This feature lets users point at (mouse), drag along (touch) or step through (keyboard) the chart to read the price, the time, and the change since the start of the selected period at that point. It turns the chart from a picture into something a retail investor can actually question ("what was it worth last Tuesday?") without leaving the calm, uncluttered detail view.

## User stories
- As a desktop user, I want to hover over the chart and see the price and time under my cursor, so that I can check what the stock was worth at a specific moment.
- As a phone user, I want to press and drag my finger along the chart to scrub through prices, so that I get the same insight on a small touch screen.
- As a phone user, I want to still be able to scroll the page normally when my finger lands on the chart, so that the chart does not trap me.
- As a keyboard or screen-reader user, I want to move through the chart's points and hear each point's price, time and change, so that the history is not locked behind a pointer.
- As an investor, I want to see how much the price had gained or lost since the start of the period at the point I'm inspecting, so that I can understand the path, not just the endpoints.

## Functional requirements
- **FR-1**: When a mouse pointer moves over the chart, the system must select the history point nearest to the pointer's horizontal position and show a readout for it, plus a visual marker on the line at that point (a dot and a vertical guide line).
- **FR-2**: On touch devices, pressing on the chart and dragging horizontally must select and follow the nearest point in the same way as FR-1, updating continuously as the finger moves.
- **FR-3**: The readout must show, for the selected point: (a) the price, formatted like other prices in the app; (b) the point's time, formatted per period as defined in FR-4; (c) the change from the first point of the loaded period to the selected point, as a signed money amount and signed percentage, coloured green for gain / red for loss / neutral for flat, always paired with a `+` / `−` sign (no sign when flat), consistent with the existing change display.
- **FR-4**: The time in the readout must be formatted according to the selected period (times in the user's local time zone and locale conventions of the app, which is en-US):
  - 1D: time of day, e.g. `2:30 PM`.
  - 1W: weekday and time of day, e.g. `Mon 2:30 PM`.
  - 1M: month and day, e.g. `Dec 3`.
  - 1Y: month, day and year, e.g. `Dec 3, 2026`.
  - 5Y: month and year, e.g. `Dec 2022`.
- **FR-5**: When the mouse leaves the chart, or the touch ends or is cancelled, the readout and marker must disappear and the chart must return to its current resting appearance (Low/High caption visible, no marker). A touch tap with no drag shows the readout only while the finger is down.
- **FR-6**: The chart must be reachable with the keyboard (it can receive focus). While focused, Left/Right arrows must move the selection one point back/forward, Home/End must jump to the first/last point, and Escape must clear the selection. On focus without a prior selection, the last (most recent) point must be selected. Losing focus must clear the selection as in FR-5.
- **FR-7**: The selected point's readout must be exposed to assistive technologies so that each change of selection via keyboard is announced (price, time, and change), and the chart must keep an accessible name that describes it and how to explore it.
- **FR-8**: The readout is a floating tooltip anchored to the selected point's marker. It must stay fully within the chart's area/viewport at every selected point (clamped at the first and last points, including on 320 px wide screens), must not cover the main price header, and on touch must be positioned so a finger on the marker does not hide it. The Low/High caption stays visible at all times.
- **FR-9**: When the chart data is replaced (period change, stock change, reload after error), any active selection must be cleared; no readout from old data may be shown against new data, and no readout is shown while the chart is loading or showing an error.
- **FR-10**: Live price ticks must not move, clear or change an active selection or its readout; the readout reflects only the historical point being inspected.
- **FR-11**: Vertical page scrolling that starts on the chart with a touch must keep working; a predominantly vertical swipe must scroll the page and must not start a scrub. A predominantly horizontal drag must scrub and must not scroll the page sideways.

## Non-functional requirements
- **NFR-1** (accessibility): Meets WCAG 2.1 AA for the new UI: readout text contrast >= 4.5:1 in both light and dark themes; gain/loss never conveyed by colour alone; a visible focus indicator on the chart; the marker remains visible in both themes.
- **NFR-2** (responsiveness): Readout updates feel immediate while scrubbing (no perceptible lag on a mid-range phone with the largest period's point count).
- **NFR-3** (motion): Any animation of the marker/readout respects the user's reduced-motion preference (no animation when reduced motion is requested).
- **NFR-4** (layout stability): Showing or hiding the readout must not shift the surrounding page content (no layout jump of the price header, period buttons or caption area).
- **NFR-5** (consistency): Prices, signed amounts and percentages use the same formatting rules already used in the detail view (e.g. a change that rounds to 0.00% is shown as flat without a sign).

## Acceptance criteria
- **AC-1** (FR-1): Given the 1D chart is shown, when the mouse moves to the horizontal position of a point, then a marker appears on the line at that point and a readout shows that point's price.
- **AC-2** (FR-1): Given the mouse is over the chart between two points, when it moves, then the selected point is always the one whose horizontal position is nearest the pointer.
- **AC-3** (FR-2): Given a touch device, when the user presses on the chart and drags horizontally from left to right, then the selected point and readout advance through the points following the finger.
- **AC-4** (FR-3): Given the period's first price is $100.00 and the selected point's price is $105.00, when that point is selected, then the readout shows `$105.00`, `+$5.00` and `+5.00%` styled as a gain.
- **AC-5** (FR-3): Given the period's first price is $100.00 and the selected point's price is $97.50, when that point is selected, then the readout shows `−$2.50` and `−2.50%` styled as a loss.
- **AC-6** (FR-3, NFR-5): Given the selected point's price equals the first price, when it is selected, then the change is shown as `$0.00` and `0.00%` with no sign and neutral styling.
- **AC-7** (FR-4): Given a point whose local time is 2:30 PM on Monday 2026-12-07, when it is selected under each period, then the time reads `2:30 PM` (1D), `Mon 2:30 PM` (1W), `Dec 7` (1M), `Dec 7, 2026` (1Y), `Dec 2026` (5Y).
- **AC-8** (FR-5): Given a readout is visible from mouse hover, when the mouse leaves the chart, then the readout and marker disappear and the Low/High caption is shown as before.
- **AC-9** (FR-5): Given a readout is visible from a touch scrub, when the finger is lifted (or the touch is cancelled), then the readout and marker disappear.
- **AC-10** (FR-6): Given the chart has no selection, when it receives keyboard focus, then the last point is selected and its readout shown.
- **AC-11** (FR-6): Given the chart is focused with point N selected, when the user presses Left / Right, then point N−1 / N+1 is selected; at the first/last point the key does nothing further.
- **AC-12** (FR-6): Given the chart is focused, when the user presses Home / End, then the first / last point is selected; when the user presses Escape or moves focus away, then the selection is cleared.
- **AC-13** (FR-7): Given a screen reader and keyboard focus on the chart, when the selection changes via arrow keys, then the new point's price, time and change (with words or signs, not colour only) are announced.
- **AC-14** (FR-8): Given a 320 px wide viewport, when the first point and then the last point are selected, then the readout is fully visible in both cases and does not overlap the current-price header.
- **AC-15** (FR-9): Given a point is selected, when the user switches period (or the history reloads), then the selection is cleared and no readout is shown while "Loading chart…" or an error is displayed, nor after the new chart appears until the user interacts again.
- **AC-16** (FR-10): Given a point is selected, when a live price tick updates the current price in the header, then the selected point, its price, time and change in the readout are unchanged.
- **AC-17** (FR-11): Given a touch device with the chart on screen, when the user swipes mostly vertically starting on the chart, then the page scrolls and no readout appears.
- **AC-18** (FR-11): Given a touch device, when the user drags mostly horizontally on the chart, then the readout follows the finger and the page does not scroll horizontally.
- **AC-19** (NFR-1): Given light theme and dark theme, when a readout is shown, then its text meets 4.5:1 contrast and the focused chart shows a visible focus indicator (manual check).
- **AC-20** (NFR-4): Given the detail view, when a readout appears and disappears, then the price header, chart and period buttons do not move (manual check).

## Out of scope
- Comparing two points (range selection / measuring between arbitrary points).
- Showing the live current price as an extra point on the chart.
- Zooming, panning, pinch gestures, or changing periods by gesture.
- Volume, OHLC/candlestick data or any data beyond `time` and `price`.
- Changes to the stock list, watchlist, or server/history data.
- Haptic feedback.

## Decisions
Answered by the user:
- Readout placement: floating tooltip next to the marker (not a fixed slot). Reflected in FR-8.
- The large price header stays live; it does not switch to the scrubbed point.
- Touch tap without drag: readout only while the finger is down.

Defaults accepted by the user:
- Selection snaps to the nearest data point (no interpolation).
- Change is measured from the period's first point.
- Times use the user's local time zone, en-US formatting, no time-zone label.
- Keyboard: one point per arrow press plus Home/End; no PageUp/PageDown.
