import {
  ProviderDataError,
  ProviderError,
  ProviderLoadTimeoutError,
  ProviderUnavailableError,
} from '../../../src/common/errors/provider-error';
import {
  OutboundHttpStatusError,
  OutboundNetworkError,
  OutboundTimeoutError,
} from '../../../src/common/http/outbound-http-errors';
import {
  OwidInvalidParameterError,
  OwidParseError,
  OwidUnsupportedChartError,
} from '../../../src/modules/providers/owid/owid-errors';

describe('provider errors', () => {
  it('should make outbound HTTP errors provider errors', () => {
    expect(new OutboundHttpStatusError('https://example.test/x', 503)).toBeInstanceOf(
      ProviderError,
    );
    expect(new OutboundTimeoutError('https://example.test/x')).toBeInstanceOf(ProviderError);
    expect(new OutboundNetworkError('https://example.test/x')).toBeInstanceOf(ProviderError);
  });

  it('should make OWID client errors provider errors', () => {
    expect(new OwidParseError('bad csv')).toBeInstanceOf(ProviderError);
    expect(new OwidInvalidParameterError('bad param')).toBeInstanceOf(ProviderError);
    expect(new OwidUnsupportedChartError('bad chart')).toBeInstanceOf(ProviderError);
  });

  it('should keep the OWID error class when adding context', () => {
    const original = new OwidParseError('bad csv');

    const contextual = original.withContext('OWID chart "x"');

    expect(contextual).toBeInstanceOf(OwidParseError);
    expect(contextual).toBeInstanceOf(ProviderError);
    expect(contextual.cause).toBe(original);
  });

  it('should preserve the message and cause of a data error', () => {
    const cause = new Error('root cause');

    const error = new ProviderDataError('World entity missing', { cause });

    expect(error).toBeInstanceOf(ProviderError);
    expect(error.name).toBe('ProviderDataError');
    expect(error.message).toBe('World entity missing');
    expect(error.cause).toBe(cause);
  });

  it('should name the limit of a load that timed out', () => {
    const error = new ProviderLoadTimeoutError(7000);

    expect(error).toBeInstanceOf(ProviderError);
    expect(error.name).toBe('ProviderLoadTimeoutError');
    expect(error.message).toBe('Provider load timed out after 7000 ms');
    expect(error.limitMs).toBe(7000);
  });

  it('should name the snapshot key and keep the cause of a failure with nothing to serve', () => {
    const cause = new OutboundTimeoutError('https://example.test/x');

    const error = new ProviderUnavailableError('ocean-health-sea-level', cause);

    expect(error).toBeInstanceOf(ProviderError);
    expect(error.name).toBe('ProviderUnavailableError');
    expect(error.snapshotKey).toBe('ocean-health-sea-level');
    expect(error.cause).toBe(cause);
    expect(error.message).toBe(
      `No data to serve for "ocean-health-sea-level": ${cause.name}: ${cause.message}`,
    );
  });

  it('should describe a non-Error cause as text', () => {
    expect(new ProviderUnavailableError('key', 'down').message).toBe(
      'No data to serve for "key": down',
    );
  });
});
