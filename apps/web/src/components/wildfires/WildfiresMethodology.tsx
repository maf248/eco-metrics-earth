import { CARD_CLASS_NAME } from '@/lib/cardClassNames';

const HEADING_ID = 'wildfires-methodology-heading';

/** Static notes on how to read the data; rendered whatever the state of the sections. */
export function WildfiresMethodology() {
  return (
    <section
      aria-labelledby={HEADING_ID}
      data-testid="wildfires-methodology"
      className={`mt-8 ${CARD_CLASS_NAME}`}
    >
      <h2 id={HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        About the data
      </h2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-fg-secondary">
        <li>
          Fires are detected by satellite. Small fires, and fires hidden by clouds or dense trees,
          can be missed.
        </li>
        <li>
          Planned burning and farm burning count too, when they are large enough to be seen from
          space.
        </li>
        <li>Land that burns twice in a year counts twice.</li>
        <li>
          A year still in progress is incomplete, so it appears only in its own section. Every other
          section ends at the last complete year.
        </li>
      </ul>
    </section>
  );
}
