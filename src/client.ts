import { BrasilApiProvider } from './providers/brasil-api.js';
import { CnpjaProvider } from './providers/cnpja.js';
import { CnpjWsProvider } from './providers/cnpj-ws.js';
import { ReceitaWsProvider } from './providers/receita-ws.js';
import { SlidingWindowRateLimiter } from './rate-limiter.js';
import { CnpjService } from './service.js';
import type { CnpjClientOptions, CnpjProvider, CnpjResult, HttpClient, RateLimiter } from './types.js';

const DEFAULT_TIMEOUT_MS = 30_000;

export class CnpjClient {
  readonly #service: CnpjService;

  public constructor(options: CnpjClientOptions = {}) {
    const timeout = options.timeout ?? DEFAULT_TIMEOUT_MS;
    const maxRequests = options.maxRequestsPerMinute ?? 3;
    if (!Number.isFinite(timeout) || timeout <= 0) throw new RangeError('timeout deve ser maior que zero.');
    if (!Number.isInteger(maxRequests) || maxRequests < 1) throw new RangeError('maxRequestsPerMinute deve ser um inteiro maior que zero.');

    if (options.providers !== undefined) {
      this.#service = new CnpjService(options.providers);
      return;
    }

    const httpClient: HttpClient = options.httpClient ?? globalThis.fetch.bind(globalThis);
    const limiter: RateLimiter = options.rateLimiter ?? new SlidingWindowRateLimiter({ maxRequests });
    const providers: CnpjProvider[] = [];
    if (options.enableCnpjWs ?? true) providers.push(new CnpjWsProvider(httpClient, limiter, timeout));
    if (options.enableReceitaWs ?? true) providers.push(new ReceitaWsProvider(httpClient, limiter, timeout));
    if (options.enableBrasilApi ?? true) providers.push(new BrasilApiProvider(httpClient, limiter, timeout));
    if (options.enableCnpja ?? true) providers.push(new CnpjaProvider(httpClient, limiter, timeout));
    this.#service = new CnpjService(providers);
  }

  public get(cnpj: string): Promise<CnpjResult> {
    return this.#service.getCnpj(cnpj);
  }

  public getFromProvider(cnpj: string, provider: string): Promise<CnpjResult> {
    return this.#service.getCnpjFromProvider(cnpj, provider);
  }
}
