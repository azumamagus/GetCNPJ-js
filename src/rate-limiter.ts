import type { RateLimiter } from './types.js';

export interface SlidingWindowRateLimiterOptions {
  maxRequests?: number;
  timeWindowMs?: number;
  clock?: () => number;
  sleeper?: (milliseconds: number) => Promise<void>;
}

export class SlidingWindowRateLimiter implements RateLimiter {
  readonly #maxRequests: number;
  readonly #timeWindowMs: number;
  readonly #clock: () => number;
  readonly #sleeper: (milliseconds: number) => Promise<void>;
  readonly #timestamps = new Map<string, number[]>();

  public constructor(options: SlidingWindowRateLimiterOptions = {}) {
    this.#maxRequests = options.maxRequests ?? 3;
    this.#timeWindowMs = options.timeWindowMs ?? 60_000;
    this.#clock = options.clock ?? Date.now;
    this.#sleeper = options.sleeper ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)));
    if (!Number.isInteger(this.#maxRequests) || this.#maxRequests < 1) {
      throw new RangeError('maxRequests deve ser um inteiro maior que zero.');
    }
    if (!Number.isFinite(this.#timeWindowMs) || this.#timeWindowMs <= 0) {
      throw new RangeError('timeWindowMs deve ser maior que zero.');
    }
  }

  public async waitIfNeeded(providerName: string): Promise<void> {
    this.#clean(providerName);
    while ((this.#timestamps.get(providerName)?.length ?? 0) >= this.#maxRequests) {
      const oldest = this.#timestamps.get(providerName)?.[0];
      if (oldest === undefined) return;
      const waitMs = oldest + this.#timeWindowMs - this.#clock();
      if (waitMs > 0) await this.#sleeper(waitMs);
      this.#clean(providerName);
    }
  }

  public recordRequest(providerName: string): void {
    const timestamps = this.#timestamps.get(providerName) ?? [];
    timestamps.push(this.#clock());
    this.#timestamps.set(providerName, timestamps);
  }

  public reset(providerName: string): void {
    this.#timestamps.delete(providerName);
  }

  public getAvailableRequests(providerName: string): number {
    this.#clean(providerName);
    return Math.max(0, this.#maxRequests - (this.#timestamps.get(providerName)?.length ?? 0));
  }

  #clean(providerName: string): void {
    const cutoff = this.#clock() - this.#timeWindowMs;
    const timestamps = (this.#timestamps.get(providerName) ?? []).filter((value) => value > cutoff);
    if (timestamps.length > 0) this.#timestamps.set(providerName, timestamps);
    else this.#timestamps.delete(providerName);
  }
}
