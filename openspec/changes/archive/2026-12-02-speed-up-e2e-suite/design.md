## Approach

### Widths

The site's layout changes only at Tailwind's default breakpoints: `sm` (640 px, 153 uses), `md` (768 px, 2 uses), `lg` (1024 px, 66 uses) and `xl` (1280 px, 3 uses). The only width logic in code, the narrow map of `ChoroplethMap` (`max-width: 639px`), switches at the same point. 360, 390 and 430 px are all below `sm`, so they get the same layout and differ only in where text wraps. The check keeps 360 px, the narrowest and the one where text wraps most, and one width per breakpoint from 768 px up. 640 px is left out: the `sm` rules are also active at 768 px, and the two `md` rules are the only difference.

### Holding the payload

A helper registers the route handler once the starting page has loaded and before the link is activated (the point where `delayNavigationPayloads` registers today, so prefetches are treated the same), with the same URL match as `delayNavigationPayloads` (`_rsc` requests and `.segments/` paths). Every matching request waits on one promise, which the test resolves right after `boundingBox()` of the skeleton, or a 10 s timer started at registration resolves, whichever comes first; then each calls `route.continue()`, ignoring the error it raises when the page has already closed. The test asserts `toBeVisible()` on the skeleton before measuring, so a missing skeleton fails after the expect timeout (5 s), not at the test timeout. The existing `delayNavigationPayloads` stays for the other tests.

### Keyboard activation

`Waste & Recycling` is the first item of the bottom navigation, and on phones and tablets the Next.js dev indicator, fixed at the bottom left, intercepts pointer events over it, so a click never reaches the link. The check activates the link with `press('Enter')`, a real user interaction that starts the same client navigation. Pointer clicks on navigation links stay covered by the other tests of the file.

### Waste and recycling skeleton

The `waste-recycling` key figures skeleton paraphrased its sentences ("billions of tonnes", "around a half"). At 1024 px the paraphrase wrapped to 3 + 2 + 2 lines and the real sentences to 2 + 1 + 3, so the map skeleton sat 39 px below the map. The sample copy now repeats the real sentences with zeros in place of the values (`0.00 billion tonnes`, `000 countries`, `00%`). A unit test requires that this skeleton holds no data, so it cannot go stale when the dataset is regenerated; zeros keep the length of the values, so the copy wraps like the real text. Measured afterwards, each key figure paragraph has the height of the real one at the four widths, and the map skeleton and the map start at the same pixel.

The canonical requirement "Content does not shift when data arrives" covers any supported width; the check samples one width per layout, as it already sampled six.

## Measurement

Before and after, on the same machine with nothing else running, `E2E_WORKERS=3 npx nx e2e web --skipNxCache -- --project=chromium-desktop --trace=off`, twice each, alternated. Also the time of the skeleton alignment tests alone, and the per-shard times of the first CI run. The results go in a `## Results` section of this file.

## Alternatives considered

- **One test per category that loops over the widths:** the skeleton exists only during a navigation, so each width still needs its own navigation; it saves only the test setup.
- **Five widths (adding 640 px):** the `sm` rules are already active at 768 px.

## Risks

- A layout regression that appears only at 390 or 430 px (one more wrapped line moving a chart by more than 28 px) is no longer caught. 360 px wraps more than both.
- A wrong hold could block a navigation: the 10 s cap bounds it.

## Results

Full `chromium-desktop` suite, `E2E_WORKERS=3`, `--trace=off`, `--skipNxCache`, on the 4-core development machine (servers started by each run):

| Run                                            | Tests                                                              | Wall time | Skeleton alignment tests |
| ---------------------------------------------- | ------------------------------------------------------------------ | --------- | ------------------------ |
| Before, first run after boot (cold dev server) | 437 (1 failed: an accessibility audit timing out on a cold server) | 510 s     | 48 tests, 163 s          |
| Before                                         | 437                                                                | 378 s     | 48 tests, 163 s          |
| After, five runs                               | 425                                                                | 357–366 s | 36 tests, 93–95 s        |

The skeleton alignment tests take about 42% less test time with three more categories × widths covered per layout, and a full run is about 3–5% shorter. In one of the five runs after the change, "restores the scroll position with the back and forward buttons" failed (scroll 174 instead of 600); it touches nothing this change touches, and it passed 15 of 15 times in isolation with this file and 15 of 15 with the original.
