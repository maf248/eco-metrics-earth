import { DataAttribution } from '@/components/DataAttribution';
import { OriginCredit } from '@/components/OriginCredit';
import type { ApiResponseMeta, DataSourceOrigin } from '@eco-metrics/shared';

interface WildfiresAttributionProps {
  testId: string;
  meta: ApiResponseMeta;
  origins: readonly DataSourceOrigin[];
}

/**
 * The "Data:" line of a section with the credit of every producer. GWIS asks for changes to be
 * indicated, so the line also says that the values are adapted.
 */
export function WildfiresAttribution({
  testId,
  meta,
  origins,
}: Readonly<WildfiresAttributionProps>) {
  return (
    <DataAttribution
      testId={testId}
      meta={meta}
      extra={
        <>
          {origins.map((origin) => (
            <span key={origin.title}>
              <OriginCredit origin={origin} />{' '}
            </span>
          ))}
          Adapted by eco-metrics earth.
        </>
      }
    />
  );
}
