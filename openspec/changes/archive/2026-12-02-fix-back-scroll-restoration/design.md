## Approach

`PendingNavigationProvider` keeps saving the position in the history entry before a client navigation and reading it on `popstate`. Instead of one `scrollTo` on the next frame, a `restoreScroll(top)` helper:

1. On the next frame, scrolls to `top`. If `window.scrollY` reached it, it stops.
2. Otherwise it observes `document.body` with a `ResizeObserver` and scrolls to `top` again on every resize, stopping once it is reached.
3. It stops after 5 s, and on the first `wheel`, `pointerdown` (mouse, touch or pen, including a drag of the scrollbar) or `keydown`, so it never moves a page the visitor has started to move.
4. The provider stops a waiting restore on the next `popstate` and on unmount, so it never moves the page of another history entry.

The observer and the listeners are removed when it stops. A `ResizeObserver` reacts to the growth itself, so there is no polling.

## Alternatives considered

- **Polling with `requestAnimationFrame`:** works, but runs every frame for as long as the page is short.
- **`history.scrollRestoration = 'auto'` alone:** the browser also restores only once, before the content has grown, which is the bug.
- **Waiting longer in the E2E test:** the position is clamped once and never retried, so no wait in the test changes the outcome.

## Risks

- A page that is shorter for good (its content changed) keeps the restore waiting until 5 s pass; it scrolls only to the bottom, which is where the browser already put it.

## Verification

Unit tests for each scenario, and the stress run that reproduced the bug: `category-navigation.spec.ts` and `a11y.spec.ts` with `--repeat-each=3` on `chromium-desktop`, before and after.

## Results

Stress run (`category-navigation.spec.ts` and `a11y.spec.ts`, `--repeat-each=3`, `chromium-desktop`): before, 1 failed of 327 (the scroll test, scroll 174 instead of 600); after, 327 of 327 passed. The scroll tests alone, 30 of 30.
