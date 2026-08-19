import { describe, expect, it, vi } from 'vitest';
import { SlidingWindowRateLimiter } from '../src/index.js';

describe('SlidingWindowRateLimiter', () => {
  it('mantém janelas independentes por provedor', () => {
    const limiter = new SlidingWindowRateLimiter({ maxRequests: 2, clock: () => 0 });
    limiter.recordRequest('A'); limiter.recordRequest('A'); limiter.recordRequest('B');
    expect(limiter.getAvailableRequests('A')).toBe(0);
    expect(limiter.getAvailableRequests('B')).toBe(1);
  });

  it('aguarda até a chamada mais antiga sair da janela', async () => {
    let now = 1_000;
    const sleeper = vi.fn(async (milliseconds: number) => { now += milliseconds; });
    const limiter = new SlidingWindowRateLimiter({ maxRequests: 1, timeWindowMs: 1_000, clock: () => now, sleeper });
    limiter.recordRequest('A');
    await limiter.waitIfNeeded('A');
    expect(sleeper).toHaveBeenCalledWith(1_000);
    expect(limiter.getAvailableRequests('A')).toBe(1);
  });
});
