import { randomUUID } from 'node:crypto';
import { SEED_RATE_LIMIT_ATTEMPTS, SEED_RATE_LIMIT_WAIT_MS } from './seed.constants';
import type { SeedApi, SeedApiFailure, SeedSignIn, SeedUpload, SeedWriteMethod } from './types';

/**
 * The admin HTTP API of an in-process app, as `npm run seed` calls it with Node's `fetch`. Every
 * write carries a fresh `Idempotency-Key`, so strict routes accept it. A rate-limited call (`429`)
 * is retried after its `Retry-After`, at least `SEED_RATE_LIMIT_WAIT_MS` times the attempt. A
 * failed call throws an error naming the method, the route, the status and the error code, never
 * a response value.
 */
export class SeedApiClient implements SeedApi {
  private authorization: string | null = null;

  constructor(private readonly baseUrl: string) {}

  /** Signs in through `POST /auth/sessions`; later calls carry the access token. */
  async signIn(email: string, password: string): Promise<void> {
    const body = await this.request<SeedSignIn>(
      'POST',
      '/auth/sessions',
      { 'Content-Type': 'application/json' },
      JSON.stringify({ email, password }),
    );
    if (body.kind !== 'staff') {
      throw new Error('Seed: POST /auth/sessions signed in a customer, not an admin');
    }
    this.authorization = `Bearer ${body.accessToken}`;
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path, {});
  }

  write<T>(method: SeedWriteMethod, path: string, body: unknown): Promise<T> {
    return this.request<T>(
      method,
      path,
      { 'Content-Type': 'application/json', 'Idempotency-Key': randomUUID() },
      JSON.stringify(body),
    );
  }

  upload<T>(method: 'POST' | 'PUT', path: string, upload: SeedUpload): Promise<T> {
    const form = new FormData();
    for (const [name, value] of Object.entries(upload.fields)) form.append(name, value);
    form.append(
      'file',
      new Blob([new Uint8Array(upload.file)], { type: 'image/jpeg' }),
      upload.filename,
    );
    return this.request<T>(method, path, { 'Idempotency-Key': randomUUID() }, form);
  }

  private async request<T>(
    method: string,
    path: string,
    headers: Record<string, string>,
    body?: string | FormData,
  ): Promise<T> {
    let response: Response;
    let text: string;
    // A rate-limited call is sent again, with the same Idempotency-Key, after a wait.
    for (let attempt = 1; ; attempt += 1) {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          ...headers,
          ...(this.authorization === null ? {} : { Authorization: this.authorization }),
        },
        ...(body === undefined ? {} : { body }),
      });
      text = await response.text();
      if (response.status !== 429 || attempt >= SEED_RATE_LIMIT_ATTEMPTS) break;
      await sleep(retryWaitMs(response.headers.get('Retry-After'), attempt));
    }
    if (!response.ok) {
      const failure = failureOf(response.status, text);
      throw new Error(
        `Seed: ${method} ${path.split('?')[0]} answered ${failure.status}${failure.code ? ` ${failure.code}` : ''}`,
      );
    }
    return (text === '' ? undefined : JSON.parse(text)) as T;
  }
}

function failureOf(status: number, text: string): SeedApiFailure {
  try {
    const parsed = JSON.parse(text) as { error?: { code?: unknown } };
    const code = parsed.error?.code;
    return { status, code: typeof code === 'string' ? code : null };
  } catch {
    return { status, code: null };
  }
}

function retryWaitMs(retryAfter: string | null, attempt: number): number {
  const seconds = Number(retryAfter);
  const fromHeader = Number.isFinite(seconds) ? seconds * 1000 : 0;
  return Math.max(fromHeader, SEED_RATE_LIMIT_WAIT_MS * attempt);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
