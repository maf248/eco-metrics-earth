## Why

Going back to a category page restores its scroll position once, on the next frame. When the page is not yet as tall as it was (its charts mount after the route), the browser clamps the position, and nothing tries again: the visitor lands higher on the page than where they left it. The E2E test "restores the scroll position with the back and forward buttons" catches it now and then under load (scroll 174 instead of 600).

## What Changes

- When the restored position is clamped because the page is still short, it is applied again each time the page grows, until it is reached.
- The retry stops when the position is reached, after 5 s, or as soon as the visitor scrolls, clicks or touches the page or uses the keyboard, and when the browser moves to another history entry.

## Non-Goals

- No change to when the position is saved, or to later returns, which stay with the browser.
- No change to the E2E test.

## Capabilities

### New Capabilities

- `back-navigation-scroll`: restoring the scroll position of a category page on back and forward navigation.

## Impact

`apps/web/src/components/PendingNavigation.tsx` and its unit tests.
