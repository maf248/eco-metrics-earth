import { Logger } from '@nestjs/common';

import {
  OUTBOUND_SLOW_REQUEST_MS,
  OutboundHttpClient,
  type OutboundFetch,
} from '../../../src/common/http/outbound-http-client.service';
import {
  OutboundHttpStatusError,
  OutboundTimeoutError,
} from '../../../src/common/http/outbound-http-errors';
import { AppConfigService } from '../../../src/config/app-config.service';

const URL_WITH_QUERY = 'https://api.example.test/v1/series.csv?token=abc&country=ARG';
const TARGET = 'api.example.test/v1/series.csv';

type Entry = [Record<string, unknown>, string];

describe('OutboundHttpClient attempt logs', () => {
  let warn: jest.SpyInstance;
  let log: jest.SpyInstance;

  function client(fetchStub: jest.Mock): OutboundHttpClient {
    return new OutboundHttpClient(
      fetchStub as unknown as OutboundFetch,
      {
        owidHttpTimeoutMs: 10_000,
      } as AppConfigService,
    );
  }

  const timeout = () => new DOMException('The operation timed out.', 'TimeoutError');
  const warnings = () => warn.mock.calls as Entry[];

  beforeEach(() => {
    jest.useFakeTimers();
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
    log.mockRestore();
    jest.useRealTimers();
  });

  it('should log a retried failure and its recovery', async () => {
    const fetchStub = jest
      .fn()
      .mockResolvedValueOnce(new Response('busy', { status: 503 }))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));

    const pending = client(fetchStub).getText(URL_WITH_QUERY);
    await jest.advanceTimersByTimeAsync(500);

    await expect(pending).resolves.toBe('ok');
    expect(warnings()).toHaveLength(1);
    const [fields, message] = warnings()[0];
    expect(fields).toEqual({
      host: 'api.example.test',
      path: '/v1/series.csv',
      attempt: 1,
      maxAttempts: 3,
      reason: 'HTTP 503',
      willRetry: true,
      durationMs: expect.any(Number),
    });
    expect(message).toBe(`Provider request attempt 1/3 failed (HTTP 503): ${TARGET}`);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][1]).toBe(`Provider request recovered on attempt 2/3: ${TARGET}`);
  });

  it('should say the last attempt gives up', async () => {
    const fetchStub = jest.fn().mockRejectedValue(timeout());

    const pending = client(fetchStub).getText(URL_WITH_QUERY);
    const assertion = expect(pending).rejects.toBeInstanceOf(OutboundTimeoutError);
    await jest.advanceTimersByTimeAsync(1500);
    await assertion;

    expect(warnings().map(([fields]) => [fields.attempt, fields.reason, fields.willRetry])).toEqual(
      [
        [1, 'timeout', true],
        [2, 'timeout', true],
        [3, 'timeout', false],
      ],
    );
    expect(log).not.toHaveBeenCalled();
  });

  it('should log a status that is not retried as giving up at once', async () => {
    const fetchStub = jest.fn().mockResolvedValue(new Response('missing', { status: 404 }));

    await expect(client(fetchStub).getText(URL_WITH_QUERY)).rejects.toBeInstanceOf(
      OutboundHttpStatusError,
    );

    expect(warnings()).toHaveLength(1);
    expect(warnings()[0][0]).toMatchObject({ reason: 'HTTP 404', willRetry: false });
  });

  it('should name a rejected fetch a network error', async () => {
    const fetchStub = jest
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(new Response('ok', { status: 200 }));

    const pending = client(fetchStub).getText(URL_WITH_QUERY);
    await jest.advanceTimersByTimeAsync(500);
    await pending;

    expect(warnings()[0][0]).toMatchObject({ reason: 'network error', willRetry: true });
  });

  it('should log a slow success', async () => {
    const fetchStub = jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          setTimeout(() => resolve(new Response('ok')), OUTBOUND_SLOW_REQUEST_MS + 1);
        }),
    );

    const pending = client(fetchStub).getText(URL_WITH_QUERY);
    await jest.advanceTimersByTimeAsync(OUTBOUND_SLOW_REQUEST_MS + 1);
    await pending;

    expect(warnings()).toHaveLength(1);
    const [fields, message] = warnings()[0];
    expect(fields.durationMs).toBe(OUTBOUND_SLOW_REQUEST_MS + 1);
    expect(message).toBe(`Slow provider request (${OUTBOUND_SLOW_REQUEST_MS + 1} ms): ${TARGET}`);
  });

  it('should log nothing for a fast success', async () => {
    await client(jest.fn().mockResolvedValue(new Response('ok'))).getText(URL_WITH_QUERY);

    expect(warn).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it('should never log the query string', async () => {
    const fetchStub = jest.fn().mockResolvedValue(new Response('missing', { status: 404 }));

    await client(fetchStub)
      .getText(URL_WITH_QUERY)
      .catch(() => undefined);

    expect(JSON.stringify(warn.mock.calls)).not.toContain('token=abc');
  });
});
