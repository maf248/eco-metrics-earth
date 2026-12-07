import { Test } from '@nestjs/testing';

import { ProviderDataError } from '../../../src/common/errors/provider-error';
import {
  OUTBOUND_FETCH,
  OutboundHttpClient,
  USER_AGENT,
} from '../../../src/common/http/outbound-http-client.service';
import {
  OutboundHttpStatusError,
  OutboundTimeoutError,
} from '../../../src/common/http/outbound-http-errors';
import { AppConfigService } from '../../../src/config/app-config.service';

describe('OutboundHttpClient.getBytes', () => {
  const url = 'https://bulks.example.org/file.zip';
  const lastModified = 'Fri, 02 Oct 2026 08:15:20 GMT';

  async function buildClient(fetchStub: jest.Mock): Promise<OutboundHttpClient> {
    const moduleRef = await Test.createTestingModule({
      providers: [
        { provide: AppConfigService, useValue: { owidHttpTimeoutMs: 10000 } as AppConfigService },
        { provide: OUTBOUND_FETCH, useValue: fetchStub },
        OutboundHttpClient,
      ],
    }).compile();

    return moduleRef.get(OutboundHttpClient);
  }

  function binary(bytes: number[], headers: Record<string, string> = {}): Response {
    return new Response(new Uint8Array(bytes), { status: 200, headers });
  }

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should return the body bytes and the Last-Modified header', async () => {
    const fetchStub = jest
      .fn()
      .mockResolvedValue(binary([80, 75, 3, 4], { 'last-modified': lastModified }));
    const client = await buildClient(fetchStub);

    const result = await client.getBytes(url, 1000);

    expect([...result.body]).toEqual([80, 75, 3, 4]);
    expect(result.lastModified).toBe(lastModified);
  });

  it('should leave lastModified undefined when the server sends no header', async () => {
    const client = await buildClient(jest.fn().mockResolvedValue(binary([1])));

    const result = await client.getBytes(url, 1000);

    expect(result.lastModified).toBeUndefined();
  });

  it('should send the identifiable User-Agent and a timeout signal', async () => {
    const fetchStub = jest.fn().mockResolvedValue(binary([1]));
    const client = await buildClient(fetchStub);

    await client.getBytes(url, 1000);

    expect(fetchStub).toHaveBeenCalledWith(
      url,
      expect.objectContaining({
        headers: { 'User-Agent': USER_AGENT },
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('should throw a ProviderDataError without retry when the body exceeds the limit', async () => {
    const fetchStub = jest.fn().mockImplementation(() => Promise.resolve(binary([1, 2, 3, 4, 5])));
    const client = await buildClient(fetchStub);

    await expect(client.getBytes(url, 4)).rejects.toBeInstanceOf(ProviderDataError);
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it('should reject a declared Content-Length over the limit before reading the body', async () => {
    const fetchStub = jest.fn().mockResolvedValue(binary([1], { 'content-length': '999' }));
    const client = await buildClient(fetchStub);

    await expect(client.getBytes(url, 10)).rejects.toBeInstanceOf(ProviderDataError);
  });

  it('should accept a body exactly at the limit', async () => {
    const client = await buildClient(jest.fn().mockResolvedValue(binary([1, 2, 3, 4])));

    await expect(client.getBytes(url, 4)).resolves.toMatchObject({
      body: new Uint8Array(4).fill(0).map((_, i) => i + 1),
    });
  });

  it('should retry a 500 and succeed on the second attempt', async () => {
    const fetchStub = jest
      .fn()
      .mockResolvedValueOnce(new Response('error', { status: 500 }))
      .mockResolvedValueOnce(binary([9]));
    const client = await buildClient(fetchStub);

    const promise = client.getBytes(url, 10);
    await jest.advanceTimersByTimeAsync(500);

    await expect(promise).resolves.toMatchObject({ body: new Uint8Array([9]) });
    expect(fetchStub).toHaveBeenCalledTimes(2);
  });

  it('should not retry a 404', async () => {
    const fetchStub = jest.fn().mockResolvedValue(new Response('no', { status: 404 }));
    const client = await buildClient(fetchStub);

    await expect(client.getBytes(url, 10)).rejects.toBeInstanceOf(OutboundHttpStatusError);
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it('should throw OutboundTimeoutError when every attempt times out', async () => {
    const fetchStub = jest
      .fn()
      .mockRejectedValue(new DOMException('The operation timed out.', 'TimeoutError'));
    const client = await buildClient(fetchStub);

    const promise = client.getBytes(url, 10);
    const expectation = expect(promise).rejects.toBeInstanceOf(OutboundTimeoutError);
    await jest.advanceTimersByTimeAsync(500);
    await jest.advanceTimersByTimeAsync(1000);

    await expectation;
    expect(fetchStub).toHaveBeenCalledTimes(3);
  });
});
