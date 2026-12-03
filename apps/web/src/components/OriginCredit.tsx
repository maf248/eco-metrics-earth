import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import type { ApiResponseMeta, DataSourceOrigin } from '@eco-metrics/shared';

interface OriginCreditProps {
  origin: DataSourceOrigin;
  testId?: string;
  /**
   * The provider and license the line above this credit already shows. An origin of the same
   * organisation drops its producer prefix, and one with that very license leaves it out, so
   * neither is printed twice.
   */
  shownAbove?: Pick<ApiResponseMeta['source'], 'provider' | 'license'>;
}

/** Ends a credit text with a period unless it already ends with punctuation. */
function sentence(text: string): string {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

/** The producer is the provider shown above, with or without an acronym: `World X (WX)`. */
function isSameOrganisation(producer: string, provider: string): boolean {
  return producer === provider || producer.startsWith(`${provider} (`);
}

/**
 * The credit an upstream license asks for, as inline text: producer, dataset
 * title and license name (both external links), then the notice and the
 * disclaimer when the origin has them. The citation is not repeated here: it is
 * listed on `/data-sources/`. Every string comes from the origin the
 * API served; nothing is written here.
 */
export function OriginCredit({ origin, testId, shownAbove }: OriginCreditProps) {
  const { producer, title, url, license, notice, disclaimer } = origin;
  const showProducer = !shownAbove || !isSameOrganisation(producer, shownAbove.provider);

  return (
    <span data-testid={testId}>
      {showProducer ? `${producer}: ` : null}
      <a href={url} target="_blank" rel="noopener noreferrer" className={LINK_CLASS_NAME}>
        {title}
      </a>
      {license.name === shownAbove?.license ? (
        '.'
      ) : (
        <>
          {' '}
          (
          <a
            href={license.url}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS_NAME}
          >
            {license.name}
          </a>
          ).
        </>
      )}
      {notice ? ` ${sentence(notice)}` : null}
      {disclaimer ? ` ${sentence(disclaimer)}` : null}
    </span>
  );
}
