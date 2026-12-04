import { OriginCredit } from '@/components/OriginCredit';
import type { ApiResponseMeta, DataSourceOrigin, PlasticPublication } from '@eco-metrics/shared';

interface PlasticCreditProps {
  origin: DataSourceOrigin;
  /** The publication the data comes from, when it is not the origin's own citation. */
  dataset?: PlasticPublication;
  meta: ApiResponseMeta;
  testId: string;
}

/** The upstream credit of a section: producer, license and notice, then the citation asked for. */
export function PlasticCredit({ origin, dataset, meta, testId }: Readonly<PlasticCreditProps>) {
  const citation = dataset?.citation ?? origin.citation;

  return (
    <div className="mt-2 space-y-1 text-sm text-fg-muted" data-testid={testId}>
      <p>
        <OriginCredit origin={origin} shownAbove={meta.source} />
      </p>
      {citation ? <p className="[overflow-wrap:anywhere]">Citation: {citation}</p> : null}
    </div>
  );
}
