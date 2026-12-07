import { OriginCredit } from '@/components/OriginCredit';
import { FOCUS_RING_CLASS_NAME, KEY_FIGURES_CLASS_NAME } from '@/lib/cardClassNames';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import { deriveReforestationKeyFigures } from '@/lib/reforestationKeyFigures';
import type { ReforestationSections } from '@/lib/reforestationStructuredData';

interface ReforestationKeyFiguresProps {
  /** The sections whose payload is shown; a missing section contributes no figure. */
  sections: ReforestationSections;
}

/**
 * The strip of up to four headline numbers, each derived from its own section's payload with its
 * period, method and source. Server-rendered text, so it is indexable and readable without
 * JavaScript; with no figure left nothing is rendered.
 */
export function ReforestationKeyFigures({ sections }: Readonly<ReforestationKeyFiguresProps>) {
  const figures = deriveReforestationKeyFigures({
    composition: sections.composition?.data,
    restoration: sections.restoration?.data,
  });
  if (figures.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Key figures"
      data-testid="reforestation-key-figures"
      className={KEY_FIGURES_CLASS_NAME}
    >
      <ul className="grid sm:grid-cols-2 sm:gap-8">
        {figures.map(({ id, label, value, lines, method, source, origin }) => (
          <li
            key={id}
            data-testid={`reforestation-key-figure-${id}`}
            className="border-t border-line-divider py-6 first:border-t-0 first:pt-0 last:pb-0 sm:border-t-0 sm:py-0"
          >
            <p className="text-sm font-medium text-fg-secondary">{label}</p>
            <p className="mt-1 whitespace-nowrap text-3xl font-bold text-fg sm:text-4xl">{value}</p>
            <div className="mt-2 space-y-1 text-sm text-fg-body">
              {lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <p className="mt-2 text-xs text-fg-muted">{method}</p>
            <p className="mt-2 text-xs text-fg-muted">
              Source: {source}
              {origin ? (
                <>
                  {' ('}
                  <a
                    href={origin.license.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={LINK_CLASS_NAME}
                  >
                    {origin.license.name}
                  </a>
                  )
                </>
              ) : null}
            </p>
            {origin ? (
              <details className="group mt-1">
                <summary
                  className={`flex min-h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-lg px-1 text-sm font-medium text-accent hover:text-accent-hover ${FOCUS_RING_CLASS_NAME} [&::-webkit-details-marker]:hidden`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7 4l6 6-6 6" />
                  </svg>
                  Citation and terms
                </summary>
                <div className="px-1 pb-2 text-xs text-fg-muted">
                  <OriginCredit origin={origin} testId={`reforestation-key-figure-${id}-credit`} />
                </div>
              </details>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
