# Design

## Technical approach

### Figure texts (`apps/web/src/lib/reforestationKeyFigures.ts`)

- `deriveExpansionFigure`: value `${expansion} vs ${deforestation}${NBSP}Mha`; `lines` is
  `['A year']` without a net loss, else `['A year; a net loss of ${netLoss}${NBSP}Mha a year']`.
  Label, method, source and `origin` are unchanged.
- `deriveRestorationFigure`: value `${Math.round(documentedShare * 100)}%`; lines
  `['${formatWhole(documented)} of about ${formatWhole(pledged)}${NBSP}Mha pledged is documented',
'In ${formatWhole(documentedCountries)} countries']`. Label, method and source unchanged.
  The interface already allows two lines.

### Strip component (`ReforestationKeyFigures.tsx`)

- Values get `whitespace-nowrap`. The longest value ("6.78 vs 10.9 Mha") at `text-3xl` (360 px,
  one column, 16 px gutter) and `sm:text-4xl` in a two-column strip must fit; the coder verifies
  at 360 px with the E2E overflow check. If it does not fit at 360 px, the value drops one size
  step below `sm` (Tailwind class only), never wraps.
- The source line of a figure with an `origin` reads `Source: {source} (<a>{license.name}</a>)`,
  the link to `origin.license.url`, same link style as `OriginCredit` (`LINK_CLASS_NAME`, new tab,
  `rel="noopener noreferrer"`). One line at the widths above: the text is short; `text-xs`.
- Right under it, a native `<details>` with summary "Citation and terms", same pattern as
  `DataTableDisclosure` (`min-h-11` summary, chevron, `FOCUS_RING_CLASS_NAME`, no JavaScript). Its
  body holds `<OriginCredit origin testId="reforestation-key-figure-expansion-credit">` in a
  `text-xs text-fg-muted` block. Content stays in the DOM when closed (native `details`), so
  assistive technology and `toContainText` in E2E see it. `DataTableDisclosure` is not reused
  because its label is fixed ("View data table"); a copy of its summary classes is kept local to
  the component (a shared extraction is out of scope).
- The disclosure is rendered only for a figure with an `origin`; the credit `<p>` wrapper
  (a `<p>` cannot hold block content) is removed.

### Why attribution stays satisfied

CC BY 4.0 asks for the creator, a title or source, a license notice with a link and an
indication of changes, in a reasonable manner for the medium; it does not require a paragraph
beside every number. The visible source line names the producer and the assessment and links the
license, and the full notice ("not modified"), the citation and the FAO no-endorsement disclaimer
are one activation away in the disclosure and present in the DOM. This is the same pattern as the
data tables, whose content sits behind a collapsed disclosure. The FAO terms (no implied
endorsement) are met because the disclaimer is shown with the figure on request, and the section
credits (`forest-expansion-origin`, `forest-composition-origin`) keep their always-visible
disclaimer further down the page, and `/data-sources/` lists the full citation.

### Skeleton (`categorySkeletons.ts`, `CategoryDataSkeleton.tsx`)

- `wrapValues` is used only by the reforestation entry (verified: the only references are the
  type, the destructuring in `FigureGrid` and that entry). It is removed, so every value is
  `whitespace-nowrap` again.
- `credit` is also used only by the reforestation entry. It is replaced by
  `disclosure?: string`: sizing text for the one-line summary, drawn under the source as one
  `Bars` line in a `min-h-11` row that matches the real summary height.
- Reforestation entry: values "6.78 vs 10.9 Mha" and "25%", the new lines, source
  "Source: FAO, Global Forest Resources Assessment 2025 (CC-BY-4.0)" (sizing text drawn as bars;
  never the literal "CC BY 4.0", which the API attribution test allows only in the origin files) and
  `disclosure: 'Citation and terms'`. The second figure's source and the others stay as is.
- The existing alignment case in `apps/web/e2e/category-navigation.spec.ts` (first chart within
  one line at 360/768/1024/1280) must stay green; the shorter strip should shrink the former
  difference, but the skeleton and the content heights are checked, not assumed.

### Tree cover chart labels (`treeCoverChangeChartOption.ts`)

- Each bar of the diverging chart gets an ECharts `label` with the signed net value in million
  hectares (two decimals, plus sign or the real minus sign), at the outer end (`position: 'right'`
  for gains, `'left'` for losses), so values read without the tooltip (user feedback: on mobile
  the small gains are thin slivers). The label takes its bar's token color (`color: 'inherit'`,
  no outline: ECharts' default label is a dark fill with a white outline, unreadable on the dark
  theme); text contrast on the card surface is 5.03 and 4.67 (light) and 6.38 and 6.6 (dark),
  above 4.5:1. The value axis keeps room for the
  labels (grid padding or `boundaryGap`) so no label is clipped at 360 px.
- The tooltip prints the net, gain and loss in one unit, million hectares (today it mixes Mha
  and thousand ha).
- The mangrove yearly gain/loss chart is not labeled: about 80 columns would clutter it, and its
  table already gives every value.

## Alternatives considered

1. **Shorten the credit text only.** Rejected: the license notice and the FAO disclaimer are
   required wording from the origin payload; cutting them would diverge from the origin files.
2. **Show a short credit inline and the full credit in a tooltip.** Rejected: tooltips are not
   keyboard- and touch-friendly and are not in the DOM for E2E.
3. **Move the credit to the section credits only.** Rejected: the cited figure would lose its own
   attribution next to the number, against the "numbers with attribution" requirement.
4. **Let values wrap but align the skeleton.** Rejected: keeps the uneven strip the user flagged.
5. **Reuse `DataTableDisclosure` with a `label` prop.** Rejected for minimality: it would change a
   widely used component; it can be unified later.

## Risk assessment

- **Overflow at 360 px**: "6.78 vs 10.9 Mha" at `text-3xl` bold is about 16 characters, near the
  limit of a 328 px column. Mitigation: E2E overflow check at 360 px and the smaller size below
  `sm` as fallback.
- **Attribution regression**: the license name must come from `origin.license`, never be
  hard-coded; tests assert link text and `href` against the payload.
- **Skeleton drift**: the skeleton text is sizing text, duplicated from the page; the alignment
  E2E at four widths guards it.
- **Axe**: a `<details>` inside a `<li>` is valid; the summary has an accessible name from its
  text. Axe in both themes stays in the E2E spec.
