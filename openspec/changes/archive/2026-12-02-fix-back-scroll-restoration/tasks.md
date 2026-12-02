## 1. Fix

- [x] 1.1 Replace the single `scrollTo` of the `popstate` handler in `PendingNavigation.tsx` with a `restoreScroll` helper that retries on body resize and stops on reach, after 5 s, on `wheel`, `pointerdown` or `keydown`, or on the next `popstate` or unmount

## 2. Tests

- [x] 2.1 Unit tests: page tall enough, page growing, visitor input stops it, 5 s limit stops it, the next `popstate` and unmount stop it, listeners removed
- [x] 2.2 Run the stress run of `design.md` and the scroll test 30 times

## 3. Gates

- [x] 3.1 `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run test`
