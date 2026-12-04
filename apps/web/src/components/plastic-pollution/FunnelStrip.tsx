import type { Funnel } from '@/lib/plasticLeakage';

interface FunnelStripProps {
  funnel: Funnel;
}

/**
 * The five steps of one year as an ordered list: each is part of the step before it, joined by
 * an arrow drawn in text. The microplastics sit beside the third step, outside the chain, because
 * they do not come from waste. A strip, not a chart: the steps span three orders of magnitude and
 * the exact numbers are the point. Stacked vertically below `lg`.
 */
export function FunnelStrip({ funnel }: Readonly<FunnelStripProps>) {
  const { steps, side, year } = funnel;

  return (
    <div data-testid="plastic-funnel">
      <ol
        aria-label={`From plastic waste to plastic in the ocean, ${year}, in millions of tonnes`}
        className="flex flex-col gap-2 lg:flex-row lg:items-stretch lg:gap-1"
      >
        {steps.map((step, index) => (
          <li
            key={step.id}
            data-testid={`plastic-funnel-${step.id}`}
            className="flex flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:gap-1"
          >
            {index > 0 ? (
              <span aria-hidden="true" className="text-center text-fg-muted lg:px-0.5">
                <span className="lg:hidden">↓</span>
                <span className="hidden lg:inline">→</span>
              </span>
            ) : null}
            <div className="flex-1 rounded-lg border border-line-strong bg-surface-raised p-3">
              <p className="text-xl font-bold text-fg">
                {step.text}&nbsp;<span className="text-sm font-medium text-fg-secondary">Mt</span>
              </p>
              <p className="mt-1 text-sm text-fg-body">{step.label}</p>
            </div>
          </li>
        ))}
      </ol>
      <p
        className="mt-3 rounded-lg border border-line-subtle p-3 text-sm text-fg-body"
        data-testid="plastic-funnel-side"
      >
        Not part of these steps: {side.microText}&nbsp;Mt of microplastics (from tyres, textiles and
        other sources, not from waste). In all, {side.totalText}&nbsp;Mt leaked to nature in {year}.
      </p>
    </div>
  );
}
