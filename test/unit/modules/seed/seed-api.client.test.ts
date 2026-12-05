import { SeedApiClient } from '../../../../src/modules/seed/seed-api.client';

function response(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers });
}

describe('SeedApiClient', () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
    jest.useRealTimers();
  });

  it('sends a rate-limited write again with the same Idempotency-Key after the wait', async () => {
    jest.useFakeTimers();
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(
        response(429, { error: { code: 'RATE_LIMITED' } }, { 'Retry-After': '1' }),
      )
      .mockResolvedValueOnce(response(201, { reference: 'MQ-1' }));
    global.fetch = fetchMock as unknown as typeof fetch;
    const client = new SeedApiClient('http://api');

    const result = client.write<{ reference: string }>('POST', '/admin/counter-holds', {});
    await jest.advanceTimersByTimeAsync(5_000);
    await expect(result).resolves.toEqual({ reference: 'MQ-1' });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const keyOf = (call: number) =>
      (fetchMock.mock.calls[call][1] as { headers: Record<string, string> }).headers[
        'Idempotency-Key'
      ];
    expect(keyOf(1)).toBe(keyOf(0));
  });

  it('gives up after the last attempt with the status and code', async () => {
    jest.useFakeTimers();
    global.fetch = jest
      .fn()
      .mockImplementation(() =>
        Promise.resolve(response(429, { error: { code: 'RATE_LIMITED' } })),
      ) as unknown as typeof fetch;
    const result = new SeedApiClient('http://api').get('/admin/showtimes');
    const settled = expect(result).rejects.toThrow(
      'Seed: GET /admin/showtimes answered 429 RATE_LIMITED',
    );
    await jest.advanceTimersByTimeAsync(10 * 60_000);
    await settled;
    expect(global.fetch).toHaveBeenCalledTimes(8);
  });
});
